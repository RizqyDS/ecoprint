const db = require("../config/database");

// ==========================================
// HELPERS
// ==========================================

const validStatuses = [
  "pending",
  "ready_to_ship",
  "shipped",
  "in_transit",
  "delivered",
  "failed",
  "returned",
];

const isValidId = (id) => /^\d+$/.test(String(id));

const getShippingStatus = (status) => {
  return validStatuses.includes(status) ? status : "pending";
};

const normalizeText = (value) => {
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  return trimmed || null;
};

const rollbackSafely = async (client, transactionStarted) => {
  if (!transactionStarted) return;

  try {
    await client.query("ROLLBACK");
  } catch (error) {
    console.error("Transaction rollback error:", error);
  }
};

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
    [userId, orderId, type, title, message, link, JSON.stringify(metadata)],
  );
};

// ==========================================
// GET ALL SHIPMENTS (ADMIN)
// ==========================================

const getAllShipments = async (req, res) => {
  try {
    const { search = "", status = "", page = 1, limit = 20 } = req.query;

    const currentPage = Math.max(parseInt(page, 10) || 1, 1);
    const pageSize = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const offset = (currentPage - 1) * pageSize;

    const conditions = [];
    const values = [];

    if (typeof search === "string" && search.trim()) {
      values.push(`%${search.trim()}%`);

      conditions.push(`
        (
          o.order_number ILIKE $${values.length}
          OR s.tracking_number ILIKE $${values.length}
          OR s.courier ILIKE $${values.length}
          OR u.name ILIKE $${values.length}
        )
      `);
    }

    if (status && validStatuses.includes(status)) {
      values.push(status);
      conditions.push(`s.status = $${values.length}`);
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    const countResult = await db.query(
      `
        SELECT COUNT(*)::int AS total
        FROM shipments s
        JOIN orders o ON o.id = s.order_id
        LEFT JOIN users u ON u.id = o.user_id
        ${whereClause}
      `,
      values,
    );

    const total = countResult.rows[0].total;

    const shipmentsResult = await db.query(
      `
        SELECT
          s.*,
          o.order_number,
          o.user_id,
          CONCAT_WS(' ', o.first_name, o.last_name) AS customer_name,
          o.email AS customer_email,
          CONCAT_WS(', ',
            NULLIF(o.street_address, ''),
            NULLIF(o.apartment, ''),
            NULLIF(o.city, ''),
            NULLIF(o.state, ''),
            NULLIF(o.postal_code, ''),
            NULLIF(o.country, '')
          ) AS shipping_address,
          o.delivery_method,
          o.shipping_status AS order_shipping_status,
          o.order_status,
          o.payment_status,
          o.total,
          u.name AS account_name,
          u.email AS account_email
        FROM shipments s
        JOIN orders o ON o.id = s.order_id
        LEFT JOIN users u ON u.id = o.user_id
        ${whereClause}
        ORDER BY s.created_at DESC, s.id DESC
        LIMIT $${values.length + 1}
        OFFSET $${values.length + 2}
      `,
      [...values, pageSize, offset],
    );

    return res.json({
      success: true,
      shipments: shipmentsResult.rows,
      pagination: {
        page: currentPage,
        limit: pageSize,
        total,
        total_pages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    console.error("Get all shipments error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve shipments.",
    });
  }
};

// ==========================================
// GET SHIPMENT DETAIL (ADMIN)
// ==========================================

const getShipmentById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid shipment ID.",
      });
    }

    const result = await db.query(
      `
        SELECT
          s.*,
          o.order_number,
          o.user_id,
          CONCAT_WS(' ', o.first_name, o.last_name) AS customer_name,
          o.email AS customer_email,
          CONCAT_WS(', ',
            NULLIF(o.street_address, ''),
            NULLIF(o.apartment, ''),
            NULLIF(o.city, ''),
            NULLIF(o.state, ''),
            NULLIF(o.postal_code, ''),
            NULLIF(o.country, '')
          ) AS shipping_address,
          o.delivery_method,
          o.shipping_status AS order_shipping_status,
          o.order_status,
          o.payment_status,
          o.total,
          u.name AS account_name,
          u.email AS account_email
        FROM shipments s
        JOIN orders o ON o.id = s.order_id
        LEFT JOIN users u ON u.id = o.user_id
        WHERE s.id = $1
      `,
      [id],
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Shipment not found.",
      });
    }

    return res.json({
      success: true,
      shipment: result.rows[0],
    });
  } catch (error) {
    console.error("Get shipment detail error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve shipment.",
    });
  }
};

// ==========================================
// CREATE SHIPMENT (ADMIN)
// ==========================================

const createShipment = async (req, res) => {
  const client = await db.connect();
  let transactionStarted = false;

  try {
    const {
      order_id,
      courier,
      courier_service,
      tracking_number,
      shipping_cost = 0,
      notes,
    } = req.body;

    if (!isValidId(order_id)) {
      return res.status(400).json({
        success: false,
        message: "Valid order ID is required.",
      });
    }

    const cost = Number(shipping_cost);

    if (!Number.isFinite(cost) || cost < 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid shipping cost.",
      });
    }

    await client.query("BEGIN");
    transactionStarted = true;

    const orderResult = await client.query(
      `
        SELECT *
        FROM orders
        WHERE id = $1
        FOR UPDATE
      `,
      [order_id],
    );

    if (!orderResult.rows.length) {
      await rollbackSafely(client, transactionStarted);
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: "Order not found.",
      });
    }

    const order = orderResult.rows[0];

    if (order.delivery_method !== "standard") {
      await rollbackSafely(client, transactionStarted);
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "Shipment can only be created for standard delivery orders.",
      });
    }

    if (order.order_status === "cancelled") {
      await rollbackSafely(client, transactionStarted);
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "Cannot create shipment for cancelled order.",
      });
    }

    if (order.payment_status !== "paid") {
      await rollbackSafely(client, transactionStarted);
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "Order must be paid before shipment creation.",
      });
    }

    const existing = await client.query(
      "SELECT id FROM shipments WHERE order_id = $1",
      [order_id],
    );

    if (existing.rows.length) {
      await rollbackSafely(client, transactionStarted);
      transactionStarted = false;

      return res.status(409).json({
        success: false,
        message: "Shipment already exists for this order.",
      });
    }

    const shipmentResult = await client.query(
      `
        INSERT INTO shipments (
          order_id,
          courier,
          courier_service,
          tracking_number,
          shipping_cost,
          status,
          notes,
          created_by
        )
        VALUES ($1, $2, $3, $4, $5, 'pending', $6, $7)
        RETURNING *
      `,
      [
        order_id,
        normalizeText(courier),
        normalizeText(courier_service),
        normalizeText(tracking_number),
        cost,
        normalizeText(notes),
        req.user.id,
      ],
    );

    const shipment = shipmentResult.rows[0];

    await client.query(
      `
        INSERT INTO shipment_status_history (
          shipment_id,
          status,
          notes,
          created_by
        )
        VALUES ($1, 'pending', $2, $3)
      `,
      [shipment.id, "Shipment created.", req.user.id],
    );

    // Synchronize initial order shipping status.
    await client.query(
      `
        UPDATE orders
        SET
          shipping_status = 'pending',
          updated_at = NOW()
        WHERE id = $1
      `,
      [order_id],
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return res.status(201).json({
      success: true,
      message: "Shipment created successfully.",
      shipment,
    });
  } catch (error) {
    await rollbackSafely(client, transactionStarted);

    console.error("Create shipment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create shipment.",
    });
  } finally {
    client.release();
  }
};

// ==========================================
// UPDATE SHIPMENT (ADMIN)
// ==========================================

const updateShipment = async (req, res) => {
  const client = await db.connect();
  let transactionStarted = false;

  try {
    const { id } = req.params;

    const { courier, courier_service, tracking_number, shipping_cost, notes } =
      req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid shipment ID.",
      });
    }

    if (
      shipping_cost !== undefined &&
      (!Number.isFinite(Number(shipping_cost)) || Number(shipping_cost) < 0)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid shipping cost.",
      });
    }

    await client.query("BEGIN");
    transactionStarted = true;

    const existing = await client.query(
      "SELECT * FROM shipments WHERE id = $1 FOR UPDATE",
      [id],
    );

    if (!existing.rows.length) {
      await rollbackSafely(client, transactionStarted);
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: "Shipment not found.",
      });
    }

    const current = existing.rows[0];

    const result = await client.query(
      `
        UPDATE shipments
        SET
          courier = $1,
          courier_service = $2,
          tracking_number = $3,
          shipping_cost = $4,
          notes = $5,
          updated_at = NOW()
        WHERE id = $6
        RETURNING *
      `,
      [
        courier !== undefined ? normalizeText(courier) : current.courier,
        courier_service !== undefined
          ? normalizeText(courier_service)
          : current.courier_service,
        tracking_number !== undefined
          ? normalizeText(tracking_number)
          : current.tracking_number,
        shipping_cost !== undefined
          ? Number(shipping_cost)
          : current.shipping_cost,
        notes !== undefined ? normalizeText(notes) : current.notes,
        id,
      ],
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return res.json({
      success: true,
      message: "Shipment updated successfully.",
      shipment: result.rows[0],
    });
  } catch (error) {
    await rollbackSafely(client, transactionStarted);

    console.error("Update shipment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update shipment.",
    });
  } finally {
    client.release();
  }
};

// ==========================================
// UPDATE SHIPMENT STATUS (ADMIN)
// ==========================================

const updateShipmentStatus = async (req, res) => {
  const client = await db.connect();
  let transactionStarted = false;

  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid shipment ID.",
      });
    }

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid shipment status.",
      });
    }

    await client.query("BEGIN");
    transactionStarted = true;

    const shipmentResult = await client.query(
      `
        SELECT
          s.*,
          o.user_id,
          o.order_number
        FROM shipments s
        JOIN orders o ON o.id = s.order_id
        WHERE s.id = $1
        FOR UPDATE OF s, o
      `,
      [id],
    );

    if (!shipmentResult.rows.length) {
      await rollbackSafely(client, transactionStarted);
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: "Shipment not found.",
      });
    }

    const shipment = shipmentResult.rows[0];

    const allowedTransitions = {
      pending: ["ready_to_ship"],
      ready_to_ship: ["shipped"],
      shipped: ["in_transit", "delivered", "failed", "returned"],
      in_transit: ["delivered", "failed", "returned"],
      failed: ["ready_to_ship", "returned"],
      returned: [],
      delivered: [],
    };

    if (
      shipment.status !== status &&
      !allowedTransitions[shipment.status]?.includes(status)
    ) {
      await rollbackSafely(client, transactionStarted);
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: `Cannot change shipment status from ${shipment.status} to ${status}.`,
      });
    }

    const statusChanged = shipment.status !== status;

    const updated = await client.query(
      `
        UPDATE shipments
        SET
          status = $1::varchar,

          shipped_at = CASE
            WHEN $1::text IN ('shipped', 'in_transit', 'delivered')
              AND shipped_at IS NULL
            THEN NOW()
            ELSE shipped_at
          END,

          delivered_at = CASE
            WHEN $1::text = 'delivered'
              AND delivered_at IS NULL
            THEN NOW()
            ELSE delivered_at
          END,

          updated_at = NOW()

        WHERE id = $2
        RETURNING *
      `,
      [status, id],
    );

    // Save history only when the status changes.
    if (statusChanged) {
      await client.query(
        `
          INSERT INTO shipment_status_history (
            shipment_id,
            status,
            notes,
            created_by
          )
          VALUES ($1, $2, $3, $4)
        `,
        [
          shipment.id,
          status,
          `Shipment status changed to ${status.replaceAll("_", " ")}.`,
          req.user.id,
        ],
      );
    }

    // Synchronize order shipping status.
    await client.query(
      `
        UPDATE orders o
          SET
          order_status = 'completed',
          updated_at = NOW()
        FROM shipments s
        WHERE s.order_id = o.id
          AND s.status = 'delivered'
          AND o.order_status = 'shipped';
      `,
      [getShippingStatus(status), shipment.order_id],
    );

    // ==========================================
    // CUSTOMER SHIPPING NOTIFICATIONS
    // ==========================================

    if (statusChanged && shipment.user_id) {
      const notificationMessages = {
        shipped: {
          type: "shipment_shipped",
          title: "Your Order Has Been Shipped!",
          message: `Your order ${shipment.order_number} has been shipped via ${shipment.courier || "the courier"}.`,
        },

        in_transit: {
          type: "shipment_in_transit",
          title: "Your Order Is On The Way!",
          message: `Your order ${shipment.order_number} is currently in transit.`,
        },

        delivered: {
          type: "shipment_delivered",
          title: "Your Order Has Been Delivered!",
          message: `Your order ${shipment.order_number} has been successfully delivered. Thank you for shopping with Arkaz Studio!`,
        },
      };

      const notification = notificationMessages[status];

      if (notification) {
        await createNotification(client, {
          userId: shipment.user_id,
          orderId: shipment.order_id,
          type: notification.type,
          title: notification.title,
          message: notification.message,
          link: `/account/orders/${shipment.order_id}`,
          metadata: {
            order_number: shipment.order_number,
            shipment_id: shipment.id,
            shipment_status: status,
            courier: shipment.courier,
            courier_service: shipment.courier_service,
            tracking_number: shipment.tracking_number,
          },
        });
      }
    }

    await client.query("COMMIT");
    transactionStarted = false;

    return res.json({
      success: true,
      message: "Shipment status updated successfully.",
      shipment: updated.rows[0],
    });
  } catch (error) {
    await rollbackSafely(client, transactionStarted);

    console.error("Update shipment status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update shipment status.",
    });
  } finally {
    client.release();
  }
};

// ==========================================
// GET MY SHIPMENT / ORDER TRACKING (CUSTOMER)
// ==========================================

const getMyShipment = async (req, res) => {
  try {
    const { orderId } = req.params;

    if (!isValidId(orderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID.",
      });
    }

    const result = await db.query(
      `
        SELECT
          s.*,
          o.order_number,
          o.order_status,
          o.shipping_status AS order_shipping_status
        FROM shipments s
        JOIN orders o ON o.id = s.order_id
        WHERE s.order_id = $1
          AND o.user_id = $2
      `,
      [orderId, req.user.id],
    );

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "Shipment not found.",
      });
    }

    const shipment = result.rows[0];

    const historyResult = await db.query(
      `
        SELECT
          id,
          status,
          notes,
          created_at
        FROM shipment_status_history
        WHERE shipment_id = $1
        ORDER BY created_at ASC, id ASC
      `,
      [shipment.id],
    );

    return res.json({
      success: true,
      shipment: {
        ...shipment,
        history: historyResult.rows,
      },
    });
  } catch (error) {
    console.error("Get customer shipment error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve shipment.",
    });
  }
};

// ==========================================
// EXPORTS
// ==========================================

module.exports = {
  getAllShipments,
  getShipmentById,
  createShipment,
  updateShipment,
  updateShipmentStatus,
  getMyShipment,
};
