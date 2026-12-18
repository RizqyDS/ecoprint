
const pool = require("../config/database");
const crypto = require("crypto");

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
      (!street_address ||
        !city ||
        !state ||
        !postal_code ||
        !country)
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
    }

    // Connect database
    client = await pool.connect();

    await client.query("BEGIN");
    transactionStarted = true;

    let subtotal = 0;
    const orderItems = [];

    // Validate products and calculate subtotal
    for (const item of items) {
      const productId = Number(item.product_id);
      const quantity = Number(item.quantity);

      const productResult = await client.query(
        `SELECT id, name, price, stock
         FROM products
         WHERE id = $1 AND is_active = TRUE
         FOR UPDATE`,
        [productId]
      );

      if (productResult.rows.length === 0) {
        throw new Error(
          `Product with ID ${productId} was not found.`
        );
      }

      const product = productResult.rows[0];

      if (Number(product.stock) < quantity) {
        throw new Error(
          `Insufficient stock for ${product.name}.`
        );
      }

      const productPrice = Number(product.price);
      const itemSubtotal = productPrice * quantity;

      subtotal += itemSubtotal;

      orderItems.push({
        product_id: product.id,
        product_name: product.name,
        product_price: productPrice,
        quantity,
        subtotal: itemSubtotal,
      });
    }

    // Shipping fee will be confirmed by admin later
    const shippingFee = 0;
    const total = subtotal + shippingFee;

    const orderNumber = generateOrderNumber();

    // Create order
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
        total,
        currency,
        shipping_status,
        order_status,
        payment_status,
        is_gift,
        gift_note,
        order_notes
      )
      VALUES (
        $1, $2, $3, $4, $5,
        $6, $7, $8, $9, $10,
        $11, $12, $13, $14,
        $15, $16, $17, $18,
        $19, $20, $21, $22,
        $23, $24
      )
      RETURNING *`,
      [
        orderNumber,
        first_name.trim(),
        last_name.trim(),
        normalizedEmail,
        phone.trim(),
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
        total,
        "IDR",
        delivery_method === "pickup" ? "confirmed" : "pending",
        "pending",
        "unpaid",
        parseBoolean(is_gift),
        gift_note || null,
        order_notes || null,
      ]
    );

    const order = orderResult.rows[0];

    // Create order items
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
        ]
      );
    }

    // Complete transaction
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
        total: order.total,
        currency: order.currency,
        order_status: order.order_status,
        payment_status: order.payment_status,
        shipping_status: order.shipping_status,
      },
    });

  } catch (error) {
    if (client && transactionStarted) {
      await client.query("ROLLBACK");
      transactionStarted = false;
    }

    console.error("Create order error:", error);

    return res.status(400).json({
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
// GET ORDER DETAIL BY ID (ADMIN)
// ==========================================
const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate order ID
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

      GROUP BY o.id
      `,
      [id]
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
// EXPORT CONTROLLERS
// ==========================================
module.exports = {
  createOrder,
  getAllOrders,
  getOrderById,
};
