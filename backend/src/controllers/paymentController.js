const crypto = require("crypto");
const db = require("../config/database");
const { snap } = require("../config/midtrans");

// ==========================================
// HELPERS
// ==========================================

const hashAccessToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

const verifyAccessToken = (token, storedHash) => {
  if (!token || !storedHash) return false;

  const incomingHash = Buffer.from(hashAccessToken(token), "hex");
  const savedHash = Buffer.from(storedHash, "hex");

  if (incomingHash.length !== savedHash.length) return false;

  return crypto.timingSafeEqual(incomingHash, savedHash);
};

const canAccessOrder = (req, order, token) => {
  const isOwner =
    req.user?.role === "customer" &&
    String(req.user.id) === String(order.user_id);

  return (
    isOwner ||
    verifyAccessToken(token, order.payment_access_token_hash)
  );
};

const getAccessToken = (req) =>
  req.body?.payment_access_token ||
  req.headers["x-payment-access-token"];

// ==========================================
// CREATE MIDTRANS SNAP PAYMENT
// POST /api/payments/create
// ==========================================

const createPayment = async (req, res) => {
  const { order_id } = req.body;
  const paymentAccessToken = getAccessToken(req);

  if (!order_id) {
    return res.status(400).json({
      success: false,
      message: "Order ID is required.",
    });
  }

  const client = await db.connect();

  try {
    await client.query("BEGIN");

    const orderResult = await client.query(
      `SELECT *
       FROM orders
       WHERE id = $1
       FOR UPDATE`,
      [order_id]
    );

    if (orderResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const order = orderResult.rows[0];

    if (!canAccessOrder(req, order, paymentAccessToken)) {
      await client.query("ROLLBACK");

      return res.status(403).json({
        success: false,
        message: "You are not authorized to access this order.",
      });
    }

    if (order.payment_status === "paid") {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "This order has already been paid.",
      });
    }

    if (order.order_status === "cancelled") {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Cancelled orders cannot be paid.",
      });
    }

    const grossAmount = Number(order.total);

    if (!Number.isSafeInteger(grossAmount) || grossAmount <= 0) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Order total must be a positive integer in IDR.",
      });
    }

    // Reuse an existing pending Snap transaction.
    const existingResult = await client.query(
      `SELECT *
       FROM payment_transactions
       WHERE order_id = $1
         AND transaction_status = 'pending'
         AND snap_token IS NOT NULL
       ORDER BY created_at DESC
       LIMIT 1`,
      [order.id]
    );

    if (existingResult.rows.length > 0) {
      const existing = existingResult.rows[0];

      await client.query("COMMIT");

      return res.status(200).json({
        success: true,
        message: "Existing payment session retrieved.",
        payment: {
          order_id: order.id,
          order_number: order.order_number,
          midtrans_order_id: existing.midtrans_order_id,
          snap_token: existing.snap_token,
          redirect_url: existing.redirect_url,
          gross_amount: existing.gross_amount,
          currency: existing.currency,
        },
      });
    }

    // A unique ID for each payment attempt.
    const midtransOrderId = `${order.order_number}-${Date.now()}`;

    const parameter = {
      transaction_details: {
        order_id: midtransOrderId,
        gross_amount: grossAmount,
      },

      customer_details: {
        first_name: order.first_name,
        last_name: order.last_name || "",
        email: order.email,
        phone: order.phone,
      },

      expiry: {
        unit: "minutes",
        duration: 60,
      },
    };

    // Request a Snap transaction from Midtrans.
    const transaction = await snap.createTransaction(parameter);

    if (!transaction.token || !transaction.redirect_url) {
      throw new Error("Midtrans did not return a valid payment session.");
    }

    await client.query(
      `INSERT INTO payment_transactions (
        order_id,
        midtrans_order_id,
        payment_provider,
        snap_token,
        redirect_url,
        gross_amount,
        currency,
        transaction_status
      )
      VALUES ($1, $2, 'midtrans', $3, $4, $5, $6, 'pending')`,
      [
        order.id,
        midtransOrderId,
        transaction.token,
        transaction.redirect_url,
        grossAmount,
        order.currency || "IDR",
      ]
    );

    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "Payment session created successfully.",
      payment: {
        order_id: order.id,
        order_number: order.order_number,
        midtrans_order_id: midtransOrderId,
        snap_token: transaction.token,
        redirect_url: transaction.redirect_url,
        gross_amount: grossAmount,
        currency: order.currency || "IDR",
      },
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Create payment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create payment session.",
    });
  } finally {
    client.release();
  }
};

// ==========================================
// GET PAYMENT STATUS
// GET /api/payments/status/:orderId
// ==========================================

const getPaymentStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const paymentAccessToken = getAccessToken(req);

    const orderResult = await db.query(
      `SELECT
        id,
        order_number,
        user_id,
        payment_status,
        order_status,
        payment_access_token_hash
       FROM orders
       WHERE id = $1`,
      [orderId]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const order = orderResult.rows[0];

    if (!canAccessOrder(req, order, paymentAccessToken)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to access this order.",
      });
    }

    const paymentResult = await db.query(
      `SELECT
        midtrans_order_id,
        transaction_id,
        snap_token,
        redirect_url,
        gross_amount,
        currency,
        transaction_status,
        fraud_status,
        payment_type,
        transaction_time,
        paid_at,
        created_at
       FROM payment_transactions
       WHERE order_id = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [order.id]
    );

    return res.status(200).json({
      success: true,
      order: {
        id: order.id,
        order_number: order.order_number,
        order_status: order.order_status,
        payment_status: order.payment_status,
      },
      payment: paymentResult.rows[0] || null,
    });
  } catch (error) {
    console.error("Get payment status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve payment status.",
    });
  }
};

// ==========================================
// MIDTRANS NOTIFICATION WEBHOOK
// POST /api/payments/notification
// ==========================================

const handleMidtransNotification = async (req, res) => {
  const notification = req.body;

  const {
    order_id,
    status_code,
    gross_amount,
    signature_key,
    transaction_id,
    transaction_status,
    fraud_status,
    payment_type,
    transaction_time,
    settlement_time,
    expiry_time,
  } = notification;

  if (
    !order_id ||
    !status_code ||
    !gross_amount ||
    !signature_key
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid notification payload.",
    });
  }

  try {
    const signatureInput =
      String(order_id) +
      String(status_code) +
      String(gross_amount) +
      process.env.MIDTRANS_SIGNATURE_KEY;

    const expectedSignature = crypto
      .createHash("sha512")
      .update(signatureInput)
      .digest("hex");

    const receivedBuffer = Buffer.from(
      String(signature_key).toLowerCase(),
      "hex"
    );

    const expectedBuffer = Buffer.from(expectedSignature, "hex");

    if (
      receivedBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(receivedBuffer, expectedBuffer)
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid Midtrans signature.",
      });
    }

    const client = await db.connect();

    try {
      await client.query("BEGIN");

      const paymentResult = await client.query(
        `SELECT *
         FROM payment_transactions
         WHERE midtrans_order_id = $1
         FOR UPDATE`,
        [order_id]
      );

      if (paymentResult.rows.length === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "Payment transaction not found.",
        });
      }

      const payment = paymentResult.rows[0];

      const expectedAmount = Number(payment.gross_amount).toFixed(2);
      const receivedAmount = Number(gross_amount).toFixed(2);

      if (
        !Number.isFinite(Number(gross_amount)) ||
        expectedAmount !== receivedAmount
      ) {
        await client.query("ROLLBACK");

        return res.status(400).json({
          success: false,
          message: "Payment amount does not match the order.",
        });
      }

      const orderResult = await client.query(
        `SELECT *
         FROM orders
         WHERE id = $1
         FOR UPDATE`,
        [payment.order_id]
      );

      if (orderResult.rows.length === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "Related order not found.",
        });
      }

      const isSuccessful =
        String(status_code) === "200" &&
        (
          transaction_status === "settlement" ||
          (
            transaction_status === "capture" &&
            fraud_status === "accept"
          )
        );

      const newPaymentStatus = isSuccessful
        ? "paid"
        : transaction_status;

      await client.query(
        `UPDATE payment_transactions
         SET
           transaction_id = COALESCE($1, transaction_id),
           transaction_status = $2,
           fraud_status = $3,
           payment_type = $4,
           transaction_time = COALESCE($5, transaction_time),
           expiry_time = COALESCE($6, expiry_time),
           paid_at = CASE
             WHEN $7 = TRUE THEN COALESCE(paid_at, NOW())
             ELSE paid_at
           END,
           notification_payload = $8,
           updated_at = NOW()
         WHERE id = $9`,
        [
          transaction_id || null,
          newPaymentStatus,
          fraud_status || null,
          payment_type || null,
          transaction_time || null,
          expiry_time || null,
          isSuccessful,
          JSON.stringify(notification),
          payment.id,
        ]
      );

      // Do not downgrade a paid order because of a delayed notification.
      if (isSuccessful) {
        await client.query(
          `UPDATE orders
           SET payment_status = 'paid',
               updated_at = NOW()
           WHERE id = $1`,
          [payment.order_id]
        );
      }

      await client.query("COMMIT");

      return res.status(200).json({
        success: true,
        message: "Midtrans notification processed successfully.",
      });
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error("Midtrans notification error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to process Midtrans notification.",
    });
  }
};

module.exports = {
  createPayment,
  getPaymentStatus,
  handleMidtransNotification,
};