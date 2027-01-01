const crypto = require("crypto");
const db = require("../config/database");
const { snap, coreApi } = require("../config/midtrans");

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

const isSuccessfulTransaction = (status) =>
  status.transaction_status === "settlement" ||
  (status.transaction_status === "capture" &&
    status.fraud_status === "accept");

const isTransactionNotFound = (error) =>
  String(error?.httpStatusCode) === "404" ||
  String(error?.ApiResponse?.status_code) === "404";

// ==========================================
// CREATE NOTIFICATION
// ==========================================

const createNotification = async (
  client,
  { userId, orderId, type, title, message, link, metadata = {} },
) => {
  await client.query(
    `INSERT INTO notifications (
      user_id,
      order_id,
      type,
      title,
      message,
      link,
      metadata
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      userId,
      orderId,
      type,
      title,
      message,
      link,
      JSON.stringify(metadata),
    ],
  );
};

// ==========================================
// SYNC SUCCESSFUL PAYMENT
// ==========================================

const syncSuccessfulPayment = async (
  client,
  payment,
  midtransStatus,
) => {
  const orderResult = await client.query(
    `SELECT *
     FROM orders
     WHERE id = $1
     FOR UPDATE`,
    [payment.order_id],
  );

  if (orderResult.rows.length === 0) {
    throw new Error("Related order not found.");
  }

  const order = orderResult.rows[0];

  if (order.payment_status !== "paid") {
    await client.query(
      `UPDATE orders
       SET payment_status = 'paid',
           updated_at = NOW()
       WHERE id = $1`,
      [order.id],
    );

    if (order.user_id) {
      await createNotification(client, {
        userId: order.user_id,
        orderId: order.id,
        type: "payment_success",
        title: "Payment Successful!",
        message: `Payment for order ${order.order_number} has been received successfully.`,
        link: `/account/orders/${order.id}`,
        metadata: {
          order_number: order.order_number,
          payment_type: midtransStatus.payment_type || null,
          transaction_id: midtransStatus.transaction_id || null,
          gross_amount: midtransStatus.gross_amount,
        },
      });
    }

    const adminResult = await client.query(
      `SELECT id
       FROM users
       WHERE role IN ('owner', 'admin')
       AND is_active = TRUE`,
    );

    for (const admin of adminResult.rows) {
      await createNotification(client, {
        userId: admin.id,
        orderId: order.id,
        type: "payment_success",
        title: "Payment Received",
        message: `Order ${order.order_number} has been paid successfully.`,
        link: "/admin/orders",
        metadata: {
          order_number: order.order_number,
          customer_email: order.email,
          payment_type: midtransStatus.payment_type || null,
          gross_amount: midtransStatus.gross_amount,
        },
      });
    }
  }
};

// ==========================================
// CREATE / REOPEN MIDTRANS SNAP PAYMENT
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

    // ==========================================
    // GET ORDER
    // ==========================================

    const orderResult = await client.query(
      `SELECT *
       FROM orders
       WHERE id = $1
       FOR UPDATE`,
      [order_id],
    );

    if (orderResult.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const order = orderResult.rows[0];

    // ==========================================
    // VALIDATE ORDER ACCESS
    // ==========================================

    if (!canAccessOrder(req, order, paymentAccessToken)) {
      await client.query("ROLLBACK");

      return res.status(403).json({
        success: false,
        message: "You are not authorized to access this order.",
      });
    }

    // ==========================================
    // VALIDATE PAYMENT STATUS
    // ==========================================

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

    if (
      !Number.isSafeInteger(grossAmount) ||
      grossAmount <= 0
    ) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Order total must be a positive integer in IDR.",
      });
    }

    // ==========================================
    // GET LATEST PAYMENT ATTEMPT
    // ==========================================

    const existingResult = await client.query(
      `SELECT *
       FROM payment_transactions
       WHERE order_id = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [order.id],
    );

    if (existingResult.rows.length > 0) {
      const existing = existingResult.rows[0];

      if (
        existing.transaction_status === "pending" &&
        existing.snap_token
      ) {
        let midtransStatus = null;
        let transactionNotFound = false;

        // ==========================================
        // CHECK EXISTING MIDTRANS TRANSACTION
        // ==========================================

        try {
          midtransStatus = await coreApi.transaction.status(
            existing.midtrans_order_id,
          );
        } catch (error) {
          console.error(
            "Check existing Midtrans transaction error:",
            error.ApiResponse || error.message,
          );

          if (isTransactionNotFound(error)) {
            transactionNotFound = true;

            await client.query(
              `UPDATE payment_transactions
               SET transaction_status = 'expire',
                   updated_at = NOW()
               WHERE id = $1`,
              [existing.id],
            );

            console.log(
              "Previous Midtrans transaction not found. Creating a new payment attempt.",
            );
          } else {
            await client.query("ROLLBACK");

            return res.status(502).json({
              success: false,
              message:
                "Unable to verify the previous payment. Please try again.",
            });
          }
        }

        // ==========================================
        // PROCESS EXISTING TRANSACTION
        // ==========================================

        if (!transactionNotFound && midtransStatus) {
          const currentStatus =
            midtransStatus.transaction_status;

          // PAYMENT ALREADY SUCCESSFUL
          if (isSuccessfulTransaction(midtransStatus)) {
            await client.query(
              `UPDATE payment_transactions
               SET
                 transaction_id = COALESCE($1, transaction_id),
                 transaction_status = $2,
                 fraud_status = $3,
                 payment_type = $4,
                 paid_at = COALESCE(paid_at, NOW()),
                 updated_at = NOW()
               WHERE id = $5`,
              [
                midtransStatus.transaction_id || null,
                currentStatus,
                midtransStatus.fraud_status || null,
                midtransStatus.payment_type || null,
                existing.id,
              ],
            );

            await syncSuccessfulPayment(
              client,
              existing,
              midtransStatus,
            );

            await client.query("COMMIT");

            return res.status(409).json({
              success: false,
              message:
                "Payment has already been completed. Please refresh your orders.",
            });
          }

          // EXISTING TRANSACTION STILL PENDING
          if (currentStatus === "pending") {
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

          // EXPIRED, CANCELLED, DENIED OR OTHER TERMINAL STATUS
          await client.query(
            `UPDATE payment_transactions
             SET
               transaction_status = $1,
               fraud_status = $2,
               updated_at = NOW()
             WHERE id = $3`,
            [
              currentStatus,
              midtransStatus.fraud_status || null,
              existing.id,
            ],
          );
        }
      }
    }

    // ==========================================
    // CREATE NEW PAYMENT ATTEMPT
    // ==========================================

    const midtransOrderId =
      `${order.order_number}-${Date.now()}`;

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

    const transaction = await snap.createTransaction(parameter);

    if (!transaction.token || !transaction.redirect_url) {
      throw new Error(
        "Midtrans did not return a valid payment session.",
      );
    }

    // ==========================================
    // SAVE NEW PAYMENT ATTEMPT
    // ==========================================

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
      ],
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
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("Payment rollback error:", rollbackError.message);
    }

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
      [orderId],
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
      [order.id],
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
// GET PAYMENT FINISH DETAILS
// GET /api/payments/finish/:midtransOrderId
// ==========================================

const getPaymentFinish = async (req, res) => {
  try {
    const { midtransOrderId } = req.params;

    if (!midtransOrderId) {
      return res.status(400).json({
        success: false,
        message: "Payment order ID is required.",
      });
    }

    const result = await db.query(
      `SELECT
        o.order_number,
        o.total,
        o.currency,
        o.payment_status,
        o.order_status,
        pt.midtrans_order_id,
        pt.gross_amount,
        pt.transaction_status,
        pt.payment_type,
        pt.transaction_time,
        pt.paid_at,
        pt.created_at
       FROM payment_transactions pt
       JOIN orders o ON o.id = pt.order_id
       WHERE pt.midtrans_order_id = $1
       LIMIT 1`,
      [midtransOrderId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Payment transaction not found.",
      });
    }

    const data = result.rows[0];

    return res.status(200).json({
      success: true,
      order: {
        order_number: data.order_number,
        total: data.total,
        currency: data.currency,
        payment_status: data.payment_status,
        order_status: data.order_status,
      },
      payment: {
        midtrans_order_id: data.midtrans_order_id,
        gross_amount: data.gross_amount,
        transaction_status: data.transaction_status,
        payment_type: data.payment_type,
        transaction_time: data.transaction_time,
        paid_at: data.paid_at,
        created_at: data.created_at,
      },
    });
  } catch (error) {
    console.error("Get payment finish error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve payment details.",
    });
  }
};

// ==========================================
// REDIRECT MIDTRANS TO FRONTEND
// GET /api/payments/finish-redirect
// ==========================================

const redirectPaymentFinish = (req, res) => {
  const params = new URLSearchParams({
    order_id: String(req.query.order_id || ""),
    status_code: String(req.query.status_code || ""),
    transaction_status: String(
      req.query.transaction_status || "",
    ),
  });

  return res.redirect(
    302,
    `http://localhost:5173/payment/finish?${params.toString()}`,
  );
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
      "hex",
    );

    const expectedBuffer = Buffer.from(
      expectedSignature,
      "hex",
    );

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
        [order_id],
      );

      if (paymentResult.rows.length === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "Payment transaction not found.",
        });
      }

      const payment = paymentResult.rows[0];

      const expectedAmount = Number(
        payment.gross_amount,
      ).toFixed(2);

      const receivedAmount = Number(
        gross_amount,
      ).toFixed(2);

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
        [payment.order_id],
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
        (transaction_status === "settlement" ||
          (transaction_status === "capture" &&
            fraud_status === "accept"));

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
          transaction_status,
          fraud_status || null,
          payment_type || null,
          transaction_time || null,
          expiry_time || null,
          isSuccessful,
          JSON.stringify(notification),
          payment.id,
        ],
      );

      if (isSuccessful) {
        await syncSuccessfulPayment(client, payment, {
          transaction_status,
          fraud_status,
          transaction_id,
          payment_type,
          gross_amount,
        });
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

// ==========================================
// EXPORT
// ==========================================

module.exports = {
  createPayment,
  getPaymentStatus,
  getPaymentFinish,
  redirectPaymentFinish,
  handleMidtransNotification,
};
