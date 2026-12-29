const pool = require("../config/database");
const crypto = require("crypto");

// ==========================================
// HELPER FUNCTIONS
// ==========================================

// Generate unique order number
const generateOrderNumber = () => {
  return `ARK-${Date.now()}-${crypto
    .randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;
};

// Parse boolean safely
const parseBoolean = (value) => {
  return value === true || value === "true";
};

// ==========================================
// NOTIFICATION HELPERS
// ==========================================

const createNotification = async (
  client,
  { userId, orderId, type, title, message, link, metadata = {} },
) => {
  if (!userId) return;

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
      orderId || null,
      type,
      title,
      message,
      link || null,
      JSON.stringify(metadata),
    ],
  );
};

const notifyAdmins = async (
  client,
  { orderId, type, title, message, metadata = {} },
) => {
  const adminResult = await client.query(
    `SELECT id
     FROM users
     WHERE role IN ('owner', 'admin')
       AND is_active = TRUE`,
  );

  for (const admin of adminResult.rows) {
    await createNotification(client, {
      userId: admin.id,
      orderId,
      type,
      title,
      message,
      link: "/admin/orders",
      metadata,
    });
  }
};

// ==========================================
// CREATE ORDER
// ==========================================
const createOrder = async (req, res) => {
  let client;
  let transactionStarted = false;

  try {
    const {
      first_name,
      last_name,
      email,
      phone,
      delivery_method,
      street_address,
      apartment,
      city,
      state,
      postal_code,
      country,
      preferred_dispatch_date,
      need_by_date,
      is_gift,
      gift_note,
      order_notes,
      items,
      discount_code,
    } = req.body;

    // Validate customer information
    if (!first_name || !last_name || !email || !phone) {
      return res.status(400).json({
        success: false,
        message: "Customer information is required.",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Invalid email address.",
      });
    }

    // Validate delivery method
    if (!["standard", "pickup"].includes(delivery_method)) {
      return res.status(400).json({
        success: false,
        message: "Invalid delivery method.",
      });
    }

    // Validate shipping address
    if (
      delivery_method === "standard" &&
      (!street_address || !city || !state || !postal_code || !country)
    ) {
      return res.status(400).json({
        success: false,
        message: "Complete shipping address is required.",
      });
    }

    // Validate order items
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Order items are required.",
      });
    }

    // Combine duplicate product IDs
    const itemMap = new Map();

    for (const item of items) {
      const productId = Number(item.product_id);
      const quantity = Number(item.quantity);

      if (
        !Number.isInteger(productId) ||
        productId <= 0 ||
        !Number.isInteger(quantity) ||
        quantity <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid product ID or quantity.",
        });
      }

      itemMap.set(productId, (itemMap.get(productId) || 0) + quantity);
    }

    const requestedItems = Array.from(itemMap, ([product_id, quantity]) => ({
      product_id,
      quantity,
    }));

    // Connect database and begin transaction
    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    let subtotal = 0;
    const orderItems = [];

    // Lock products in ascending ID order
    const productIds = requestedItems
      .map((item) => item.product_id)
      .sort((a, b) => a - b);

    const productsResult = await client.query(
      `SELECT id, name, price, stock
       FROM products
       WHERE id = ANY($1::BIGINT[])
         AND is_active = TRUE
       ORDER BY id ASC
       FOR UPDATE`,
      [productIds],
    );

    const products = new Map(
      productsResult.rows.map((product) => [String(product.id), product]),
    );

    // Validate products and calculate subtotal
    for (const item of requestedItems) {
      const product = products.get(String(item.product_id));

      if (!product) {
        const error = new Error(
          `Product with ID ${item.product_id} was not found or is inactive.`,
        );
        error.statusCode = 400;
        throw error;
      }

      if (Number(product.stock) < item.quantity) {
        const error = new Error(
          `Insufficient stock for ${product.name}. Available: ${product.stock}, Requested: ${item.quantity}.`,
        );
        error.statusCode = 400;
        throw error;
      }

      const productPrice = Number(product.price);
      const itemSubtotal = productPrice * item.quantity;

      subtotal += itemSubtotal;

      orderItems.push({
        product_id: product.id,
        product_name: product.name,
        product_price: productPrice,
        quantity: item.quantity,
        subtotal: itemSubtotal,
      });
    }

    subtotal = Math.round(subtotal * 100) / 100;

    // Shipping fee will be confirmed by admin later
    const shippingFee = 0;

    // ==========================================
    // VALIDATE AND CALCULATE DISCOUNT
    // ==========================================

    let discountId = null;
    let appliedDiscountCode = null;
    let discountAmount = 0;

    if (discount_code && String(discount_code).trim()) {
      const normalizedCode = String(discount_code).trim().toUpperCase();

      const discountResult = await client.query(
        `SELECT *
         FROM discounts
         WHERE UPPER(code) = $1
         FOR UPDATE`,
        [normalizedCode],
      );

      if (discountResult.rows.length === 0) {
        const error = new Error("Discount code not found.");
        error.statusCode = 400;
        throw error;
      }

      const discount = discountResult.rows[0];
      const now = new Date();

      if (!discount.is_active) {
        const error = new Error("This discount code is inactive.");
        error.statusCode = 400;
        throw error;
      }

      if (new Date(discount.starts_at) > now) {
        const error = new Error("This discount code is not available yet.");
        error.statusCode = 400;
        throw error;
      }

      if (discount.expires_at && new Date(discount.expires_at) <= now) {
        const error = new Error("This discount code has expired.");
        error.statusCode = 400;
        throw error;
      }

      if (
        discount.usage_limit !== null &&
        Number(discount.usage_count) >= Number(discount.usage_limit)
      ) {
        const error = new Error(
          "This discount code has reached its usage limit.",
        );
        error.statusCode = 400;
        throw error;
      }

      if (subtotal < Number(discount.min_purchase)) {
        const minimum = Number(discount.min_purchase).toLocaleString("id-ID");

        const error = new Error(`Minimum purchase is Rp${minimum}.`);
        error.statusCode = 400;
        throw error;
      }

      if (discount.discount_type === "percentage") {
        discountAmount = (subtotal * Number(discount.discount_value)) / 100;

        if (discount.max_discount !== null) {
          discountAmount = Math.min(
            discountAmount,
            Number(discount.max_discount),
          );
        }
      } else if (discount.discount_type === "fixed") {
        discountAmount = Number(discount.discount_value);
      } else {
        const error = new Error("Invalid discount type.");
        error.statusCode = 400;
        throw error;
      }

      discountAmount = Math.min(Math.max(discountAmount, 0), subtotal);

      discountAmount = Math.round(discountAmount * 100) / 100;

      discountId = discount.id;
      appliedDiscountCode = discount.code;
    }

    const total = Math.max(
      0,
      Math.round((subtotal + shippingFee - discountAmount) * 100) / 100,
    );

    // Get logged-in customer ID
    const userId = req.user?.role === "customer" ? req.user.id : null;

    const orderNumber = generateOrderNumber();

    // ==========================================
    // GENERATE PAYMENT ACCESS TOKEN
    // ==========================================

    const paymentAccessToken = crypto.randomBytes(32).toString("hex");

    const paymentAccessTokenHash = crypto
      .createHash("sha256")
      .update(paymentAccessToken)
      .digest("hex");

    // ==========================================
    // CREATE ORDER
    // ==========================================

    const orderResult = await client.query(
      `INSERT INTO orders (
        order_number,
        first_name,
        last_name,
        email,
        phone,
        delivery_method,
        street_address,
        apartment,
        city,
        state,
        postal_code,
        country,
        preferred_dispatch_date,
        need_by_date,
        subtotal,
        shipping_fee,
        discount_id,
        discount_code,
        discount_amount,
        total,
        currency,
        shipping_status,
        order_status,
        payment_status,
        is_gift,
        gift_note,
        order_notes,
        user_id,
        inventory_deducted,
        payment_access_token_hash
      )
      VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9, $10,
        $11, $12, $13, $14,
        $15, $16, $17, $18, $19,
        $20, $21, $22, $23, $24,
        $25, $26, $27, $28, FALSE, $29
      )
      RETURNING *`,
      [
        orderNumber,
        String(first_name).trim(),
        String(last_name).trim(),
        normalizedEmail,
        String(phone).trim(),
        delivery_method,
        street_address || null,
        apartment || null,
        city || null,
        state || null,
        postal_code || null,
        country || null,
        preferred_dispatch_date || null,
        need_by_date || null,
        subtotal,
        shippingFee,
        discountId,
        appliedDiscountCode,
        discountAmount,
        total,
        "IDR",
        delivery_method === "pickup" ? "confirmed" : "pending",
        "pending",
        "unpaid",
        parseBoolean(is_gift),
        gift_note || null,
        order_notes || null,
        userId,
        paymentAccessTokenHash,
      ],
    );

    const order = orderResult.rows[0];

    // ==========================================
    // CREATE ORDER ITEMS
    // ==========================================

    for (const item of orderItems) {
      await client.query(
        `INSERT INTO order_items (
          order_id,
          product_id,
          product_name,
          product_price,
          quantity,
          subtotal
        )
        VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          order.id,
          item.product_id,
          item.product_name,
          item.product_price,
          item.quantity,
          item.subtotal,
        ],
      );
    }

    // ==========================================
    // RECORD DISCOUNT USAGE
    // ==========================================

    if (discountId !== null) {
      await client.query(
        `UPDATE discounts
         SET
           usage_count = usage_count + 1,
           updated_at = NOW()
         WHERE id = $1`,
        [discountId],
      );

      await client.query(
        `INSERT INTO discount_usages (
          discount_id,
          order_id,
          discount_code,
          customer_id,
          customer_email,
          discount_amount
        )
        VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          discountId,
          order.id,
          appliedDiscountCode,
          userId,
          normalizedEmail,
          discountAmount,
        ],
      );
    }

    // ==========================================
    // CREATE ORDER NOTIFICATIONS
    // ==========================================

    // CUSTOMER NOTIFICATION
    if (userId) {
      await createNotification(client, {
        userId,
        orderId: order.id,
        type: "order_created",
        title: "Order Placed Successfully!",
        message: `Your order ${order.order_number} has been placed successfully. Please complete your payment.`,
        link: `/account/orders/${order.id}`,
        metadata: {
          order_number: order.order_number,
          total: order.total,
          payment_status: order.payment_status,
        },
      });
    }

    // ADMIN AND OWNER NOTIFICATIONS
    await notifyAdmins(client, {
      orderId: order.id,
      type: "new_order",
      title: "New Order Received",
      message: `A new order ${order.order_number} has been received.`,
      metadata: {
        order_number: order.order_number,
        customer_name: `${first_name} ${last_name}`,
        customer_email: normalizedEmail,
        total: order.total,
      },
    });

    // ==========================================
    // COMMIT TRANSACTION
    // ==========================================

    await client.query("COMMIT");
    transactionStarted = false;

    return res.status(201).json({
      success: true,
      message: "Order created successfully.",
      order: {
        id: order.id,
        order_number: order.order_number,
        subtotal: order.subtotal,
        shipping_fee: order.shipping_fee,
        discount_id: order.discount_id,
        discount_code: order.discount_code,
        discount_amount: order.discount_amount,
        total: order.total,
        currency: order.currency,
        order_status: order.order_status,
        payment_status: order.payment_status,
        shipping_status: order.shipping_status,
        inventory_deducted: order.inventory_deducted,

        // Only returned once during order creation
        payment_access_token: paymentAccessToken,
      },
    });
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Create order rollback error:", rollbackError);
      }
    }

    console.error("Create order error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to create order.",
    });
  } finally {
    if (client) {
      client.release();
    }
  }
};

// ==========================================
// GET ALL ORDERS (ADMIN)
// ==========================================
const getAllOrders = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        o.id,
        o.order_number,
        o.first_name,
        o.last_name,
        o.email,
        o.phone,
        o.delivery_method,
        o.street_address,
        o.apartment,
        o.city,
        o.state,
        o.postal_code,
        o.country,
        o.preferred_dispatch_date,
        o.need_by_date,
        o.subtotal,
        o.shipping_fee,
        o.discount_code,
        o.discount_amount,
        o.total,
        o.currency,
        o.shipping_status,
        o.order_status,
        o.payment_status,
        o.inventory_deducted,
        o.is_gift,
        o.gift_note,
        o.order_notes,
        o.created_at,
        o.updated_at,

        COALESCE(
          json_agg(
            json_build_object(
              'id', oi.id,
              'product_id', oi.product_id,
              'product_name', oi.product_name,
              'product_price', oi.product_price,
              'quantity', oi.quantity,
              'subtotal', oi.subtotal
            )
          ) FILTER (WHERE oi.id IS NOT NULL),
          '[]'::json
        ) AS items

      FROM orders o

      LEFT JOIN order_items oi
        ON oi.order_id = o.id

      GROUP BY o.id
      ORDER BY o.created_at DESC
    `);

    return res.status(200).json({
      success: true,
      total: result.rows.length,
      orders: result.rows,
    });
  } catch (error) {
    console.error("Get all orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve orders.",
    });
  }
};

// ==========================================
// GET MY ORDERS (CUSTOMER)
// ==========================================
const getMyOrders = async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT
        o.id,
        o.order_number,
        o.first_name,
        o.last_name,
        o.email,
        o.phone,
        o.delivery_method,
        o.street_address,
        o.city,
        o.state,
        o.postal_code,
        o.country,
        o.subtotal,
        o.shipping_fee,
        o.total,
        o.currency,
        o.shipping_status,
        o.order_status,
        o.payment_status,
        o.created_at,
        o.updated_at,

        COALESCE(
          json_agg(
            json_build_object(
              'id', oi.id,
              'product_id', oi.product_id,
              'product_name', oi.product_name,
              'product_price', oi.product_price,
              'quantity', oi.quantity,
              'subtotal', oi.subtotal
            )
          ) FILTER (WHERE oi.id IS NOT NULL),
          '[]'::json
        ) AS items

      FROM orders o

      LEFT JOIN order_items oi
        ON oi.order_id = o.id

      WHERE o.user_id = $1

      GROUP BY o.id
      ORDER BY o.created_at DESC
      `,
      [req.user.id],
    );

    return res.status(200).json({
      success: true,
      total: result.rows.length,
      orders: result.rows,
    });
  } catch (error) {
    console.error("Get my orders error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve your orders.",
    });
  }
};

// ==========================================
// GET MY ORDER DETAIL (CUSTOMER)
// ==========================================
const getMyOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      SELECT
        o.id,
        o.order_number,
        o.first_name,
        o.last_name,
        o.email,
        o.phone,
        o.delivery_method,
        o.street_address,
        o.apartment,
        o.city,
        o.state,
        o.postal_code,
        o.country,
        o.preferred_dispatch_date,
        o.need_by_date,
        o.subtotal,
        o.shipping_fee,
        o.discount_code,
        o.discount_amount,
        o.total,
        o.currency,
        o.shipping_status,
        o.order_status,
        o.payment_status,
        o.is_gift,
        o.gift_note,
        o.order_notes,
        o.created_at,
        o.updated_at,

        COALESCE(
          json_agg(
            json_build_object(
              'id', oi.id,
              'product_id', oi.product_id,
              'product_name', oi.product_name,
              'product_price', oi.product_price,
              'quantity', oi.quantity,
              'subtotal', oi.subtotal
            )
          ) FILTER (WHERE oi.id IS NOT NULL),
          '[]'::json
        ) AS items

      FROM orders o

      LEFT JOIN order_items oi
        ON oi.order_id = o.id

      WHERE o.id = $1
        AND o.user_id = $2

      GROUP BY o.id
      `,
      [id, req.user.id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    return res.status(200).json({
      success: true,
      order: result.rows[0],
    });
  } catch (error) {
    console.error("Get customer order detail error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve order details.",
    });
  }
};

// ==========================================
// CANCEL MY ORDER (CUSTOMER)
// ==========================================
const cancelMyOrder = async (req, res) => {
  let client;
  let transactionStarted = false;

  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    const orderResult = await client.query(
      `SELECT
         id,
         order_number,
         order_status,
         payment_status,
         inventory_deducted
       FROM orders
       WHERE id = $1
         AND user_id = $2
       FOR UPDATE`,
      [id, req.user.id],
    );

    if (orderResult.rows.length === 0) {
      const error = new Error("Order not found.");
      error.statusCode = 404;
      throw error;
    }

    const order = orderResult.rows[0];

    if (order.order_status !== "pending") {
      const error = new Error(
        `This order cannot be cancelled because its status is ${order.order_status}.`,
      );

      error.statusCode = 400;
      throw error;
    }

    if (order.payment_status !== "unpaid") {
      const error = new Error(
        "This order cannot be cancelled because payment has already been made. Please contact Arkaz Studio.",
      );

      error.statusCode = 400;
      throw error;
    }

    if (order.inventory_deducted) {
      const error = new Error(
        "This order requires inventory review before cancellation. Please contact Arkaz Studio.",
      );

      error.statusCode = 409;
      throw error;
    }

    const updatedResult = await client.query(
      `UPDATE orders
       SET
         order_status = 'cancelled',
         updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [id],
    );

    // ==========================================
    // ORDER CANCELLATION NOTIFICATIONS
    // ==========================================

    await createNotification(client, {
      userId: req.user.id,
      orderId: order.id,
      type: "order_cancelled",
      title: "Order Cancelled",
      message: `Your order ${order.order_number} has been cancelled successfully.`,
      link: `/account/orders/${order.id}`,
      metadata: {
        order_number: order.order_number,
        cancelled_by: "customer",
      },
    });

    await notifyAdmins(client, {
      orderId: order.id,
      type: "order_cancelled",
      title: "Order Cancelled by Customer",
      message: `Customer has cancelled order ${order.order_number}.`,
      metadata: {
        order_number: order.order_number,
        cancelled_by: "customer",
      },
    });

    await client.query("COMMIT");
    transactionStarted = false;

    return res.status(200).json({
      success: true,
      message: "Order cancelled successfully.",
      order: updatedResult.rows[0],
    });
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Cancel order rollback error:", rollbackError);
      }
    }

    console.error("Cancel customer order error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to cancel order.",
    });
  } finally {
    if (client) {
      client.release();
    }
  }
};

// ==========================================
// GET ORDER DETAIL BY ID (ADMIN)
// ==========================================
const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const result = await pool.query(
      `
      SELECT
        o.id,
        o.order_number,
        o.first_name,
        o.last_name,
        o.email,
        o.phone,
        o.delivery_method,
        o.street_address,
        o.apartment,
        o.city,
        o.state,
        o.postal_code,
        o.country,
        o.preferred_dispatch_date,
        o.need_by_date,
        o.subtotal,
        o.shipping_fee,
        o.discount_code,
        o.discount_amount,
        o.total,
        o.currency,
        o.shipping_status,
        o.order_status,
        o.payment_status,
        o.inventory_deducted,
        o.is_gift,
        o.gift_note,
        o.order_notes,
        o.created_at,
        o.updated_at,

        COALESCE(
          json_agg(
            json_build_object(
              'id', oi.id,
              'product_id', oi.product_id,
              'product_name', oi.product_name,
              'product_price', oi.product_price,
              'quantity', oi.quantity,
              'subtotal', oi.subtotal
            )
          ) FILTER (WHERE oi.id IS NOT NULL),
          '[]'::json
        ) AS items

      FROM orders o

      LEFT JOIN order_items oi
        ON oi.order_id = o.id

      WHERE o.id = $1

      GROUP BY o.id
      `,
      [id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    return res.status(200).json({
      success: true,
      order: result.rows[0],
    });
  } catch (error) {
    console.error("Get order detail error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve order details.",
    });
  }
};

// ==========================================
// UPDATE ORDER STATUS (ADMIN)
// ==========================================
const updateOrderStatus = async (req, res) => {
  let client;
  let transactionStarted = false;

  try {
    const { id } = req.params;
    const { order_status } = req.body;

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const allowedStatuses = [
      "pending",
      "confirmed",
      "processing",
      "shipped",
      "completed",
      "cancelled",
    ];

    if (!allowedStatuses.includes(order_status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order status.",
      });
    }

    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    const orderResult = await client.query(
      `SELECT *
       FROM orders
       WHERE id = $1
       FOR UPDATE`,
      [id],
    );

    if (orderResult.rows.length === 0) {
      const error = new Error("Order not found.");
      error.statusCode = 404;
      throw error;
    }

    const order = orderResult.rows[0];
    const currentStatus = order.order_status;
    const inventoryDeducted = order.inventory_deducted;

    if (currentStatus === order_status) {
      await client.query("COMMIT");
      transactionStarted = false;

      return res.status(200).json({
        success: true,
        message: "Order status is already up to date.",
        order,
      });
    }

    const allowedTransitions = {
      pending: ["confirmed", "cancelled"],
      confirmed: ["processing", "cancelled"],
      processing: ["shipped", "cancelled"],
      shipped: ["completed"],
      completed: [],
      cancelled: ["confirmed"],
    };

    if (!allowedTransitions[currentStatus]?.includes(order_status)) {
      const error = new Error(
        `Cannot change order status from ${currentStatus} to ${order_status}.`,
      );

      error.statusCode = 400;
      throw error;
    }

    // Prevent cancellation of paid orders until refund workflow exists
    if (order_status === "cancelled" && order.payment_status === "paid") {
      const error = new Error(
        "Paid orders cannot be cancelled before the refund process is completed.",
      );

      error.statusCode = 409;
      throw error;
    }

    // Get ordered products
    const itemsResult = await client.query(
      `SELECT
         product_id,
         SUM(quantity)::INTEGER AS quantity
       FROM order_items
       WHERE order_id = $1
       GROUP BY product_id
       ORDER BY product_id ASC`,
      [id],
    );

    const items = itemsResult.rows;

    // ==========================================
    // DEDUCT INVENTORY
    // ==========================================
    if (order_status === "confirmed" && !inventoryDeducted) {
      if (
        items.length === 0 ||
        items.some((item) => item.product_id === null)
      ) {
        const error = new Error(
          "Cannot deduct inventory because one or more products are unavailable.",
        );

        error.statusCode = 400;
        throw error;
      }

      const productIds = items.map((item) => item.product_id);

      const productsResult = await client.query(
        `SELECT id, name, stock
         FROM products
         WHERE id = ANY($1::BIGINT[])
         ORDER BY id ASC
         FOR UPDATE`,
        [productIds],
      );

      const products = new Map(
        productsResult.rows.map((product) => [String(product.id), product]),
      );

      if (products.size !== productIds.length) {
        const error = new Error("One or more products could not be found.");

        error.statusCode = 400;
        throw error;
      }

      // Validate stock before deduction
      for (const item of items) {
        const product = products.get(String(item.product_id));

        if (Number(product.stock) < Number(item.quantity)) {
          const error = new Error(
            `Insufficient stock for ${product.name}. Available: ${product.stock}, Required: ${item.quantity}.`,
          );

          error.statusCode = 400;
          throw error;
        }
      }

      // Deduct stock and record stock movement
      for (const item of items) {
        const product = products.get(String(item.product_id));

        const stockBefore = Number(product.stock);
        const quantity = Number(item.quantity);

        const updateResult = await client.query(
          `UPDATE products
           SET
             stock = stock - $1,
             updated_at = CURRENT_TIMESTAMP
           WHERE id = $2
             AND stock >= $1
           RETURNING id, stock`,
          [quantity, item.product_id],
        );

        if (updateResult.rows.length === 0) {
          const error = new Error(
            "Stock changed during the operation. Please try again.",
          );

          error.statusCode = 409;
          throw error;
        }

        await client.query(
          `INSERT INTO stock_movements (
            product_id,
            product_name,
            movement_type,
            quantity,
            stock_before,
            stock_after,
            reference_type,
            reference_id,
            note
          )
          VALUES (
            $1, $2, 'out', $3, $4, $5,
            'order', $6, $7
          )`,
          [
            product.id,
            product.name,
            quantity,
            stockBefore,
            Number(updateResult.rows[0].stock),
            id,
            `Stock deducted for order ${order.order_number}`,
          ],
        );
      }

      await client.query(
        `UPDATE orders
         SET inventory_deducted = TRUE
         WHERE id = $1`,
        [id],
      );
    }

    // ==========================================
    // RESTORE INVENTORY
    // ==========================================
    if (order_status === "cancelled" && inventoryDeducted) {
      if (
        items.length === 0 ||
        items.some((item) => item.product_id === null)
      ) {
        const error = new Error(
          "Cannot restore inventory because one or more product references are missing.",
        );

        error.statusCode = 400;
        throw error;
      }

      const productIds = items.map((item) => item.product_id);

      const productsResult = await client.query(
        `SELECT id, name, stock
         FROM products
         WHERE id = ANY($1::BIGINT[])
         ORDER BY id ASC
         FOR UPDATE`,
        [productIds],
      );

      const products = new Map(
        productsResult.rows.map((product) => [String(product.id), product]),
      );

      if (products.size !== productIds.length) {
        const error = new Error(
          "Cannot restore inventory because one or more products no longer exist.",
        );

        error.statusCode = 400;
        throw error;
      }

      for (const item of items) {
        const product = products.get(String(item.product_id));

        const stockBefore = Number(product.stock);
        const quantity = Number(item.quantity);

        const updateResult = await client.query(
          `UPDATE products
           SET
             stock = stock + $1,
             updated_at = CURRENT_TIMESTAMP
           WHERE id = $2
           RETURNING id, stock`,
          [quantity, item.product_id],
        );

        if (updateResult.rows.length === 0) {
          const error = new Error(
            `Could not restore stock for ${product.name}.`,
          );

          error.statusCode = 409;
          throw error;
        }

        await client.query(
          `INSERT INTO stock_movements (
            product_id,
            product_name,
            movement_type,
            quantity,
            stock_before,
            stock_after,
            reference_type,
            reference_id,
            note
          )
          VALUES (
            $1, $2, 'in', $3, $4, $5,
            'order', $6, $7
          )`,
          [
            product.id,
            product.name,
            quantity,
            stockBefore,
            Number(updateResult.rows[0].stock),
            id,
            `Stock restored for cancelled order ${order.order_number}`,
          ],
        );
      }

      await client.query(
        `UPDATE orders
         SET inventory_deducted = FALSE
         WHERE id = $1`,
        [id],
      );
    }

    // ==========================================
    // UPDATE ORDER STATUS
    // ==========================================
    const updatedOrderResult = await client.query(
      `UPDATE orders
       SET
         order_status = $1,
         updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING *`,
      [order_status, id],
    );

    // ==========================================
    // CUSTOMER ORDER STATUS NOTIFICATION
    // ==========================================

    const statusNotifications = {
      confirmed: {
        type: "order_confirmed",
        title: "Order Confirmed!",
        message: `Your order ${order.order_number} has been confirmed and is ready for processing.`,
      },

      processing: {
        type: "order_processing",
        title: "Order Is Being Processed",
        message: `Your order ${order.order_number} is now being prepared by Arkaz Studio.`,
      },

      shipped: {
        type: "order_shipped",
        title: "Your Order Has Been Shipped!",
        message: `Your order ${order.order_number} has been shipped.`,
      },

      completed: {
        type: "order_completed",
        title: "Order Completed!",
        message: `Your order ${order.order_number} has been completed. Thank you for shopping with Arkaz Studio!`,
      },

      cancelled: {
        type: "order_cancelled",
        title: "Order Cancelled",
        message: `Your order ${order.order_number} has been cancelled by Arkaz Studio.`,
      },
    };

    const notification = statusNotifications[order_status];

    if (notification && order.user_id) {
      await createNotification(client, {
        userId: order.user_id,
        orderId: order.id,
        type: notification.type,
        title: notification.title,
        message: notification.message,
        link: `/account/orders/${order.id}`,
        metadata: {
          order_number: order.order_number,
          previous_status: currentStatus,
          new_status: order_status,
        },
      });
    }

    await client.query("COMMIT");
    transactionStarted = false;

    return res.status(200).json({
      success: true,
      message:
        "Order status, inventory, and stock history updated successfully.",
      order: updatedOrderResult.rows[0],
    });
  } catch (error) {
    if (client && transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("Rollback error:", rollbackError);
      }

      transactionStarted = false;
    }

    console.error("Update order status error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to update order status.",
    });
  } finally {
    if (client) {
      client.release();
    }
  }
};

// ==========================================
// EXPORT CONTROLLERS
// ==========================================
module.exports = {
  createOrder,
  getAllOrders,
  getOrderById,
  getMyOrders,
  getMyOrderById,
  cancelMyOrder,
  updateOrderStatus,
};
