
const pool = require("../config/database");

// ==========================================
// GET CUSTOMER STATISTICS
// ==========================================
const getCustomerStats = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*)::INTEGER AS total_customers,
        COUNT(*) FILTER (
          WHERE is_active = TRUE
        )::INTEGER AS active_customers,
        COUNT(*) FILTER (
          WHERE is_active = FALSE
        )::INTEGER AS inactive_customers
      FROM users
      WHERE role = 'customer'
    `);

    const orderResult = await pool.query(`
      SELECT COUNT(*)::INTEGER AS total_orders
      FROM orders o
      INNER JOIN users u ON u.id = o.user_id
      WHERE u.role = 'customer'
    `);

    return res.status(200).json({
      success: true,
      stats: {
        ...result.rows[0],
        total_orders: orderResult.rows[0].total_orders,
      },
    });
  } catch (error) {
    console.error("Get customer stats error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve customer statistics.",
    });
  }
};

// ==========================================
// GET CUSTOMER ANALYTICS
// ==========================================
const getCustomerAnalytics = async (req, res) => {
  try {
    // Allowed periods: 3, 6, 12, 24 months
    const allowedPeriods = [3, 6, 12, 24];

    const requestedMonths = Number.parseInt(
      req.query.months,
      10
    );

    const months = allowedPeriods.includes(requestedMonths)
      ? requestedMonths
      : 12;

    // ======================================
    // MONTHLY CUSTOMER GROWTH
    // ======================================
    const growthResult = await pool.query(
      `
      WITH months AS (
        SELECT generate_series(
          date_trunc('month', CURRENT_DATE)
            - (($1::INTEGER - 1) * INTERVAL '1 month'),
          date_trunc('month', CURRENT_DATE),
          INTERVAL '1 month'
        ) AS month_start
      )

      SELECT
        TO_CHAR(m.month_start, 'YYYY-MM') AS month,
        TO_CHAR(m.month_start, 'Mon YYYY') AS label,
        COUNT(u.id)::INTEGER AS total_customers

      FROM months m

      LEFT JOIN users u
        ON u.role = 'customer'
        AND u.created_at >= m.month_start
        AND u.created_at < m.month_start + INTERVAL '1 month'

      GROUP BY m.month_start

      ORDER BY m.month_start ASC
      `,
      [months]
    );

    // ======================================
    // TOP 5 CUSTOMERS BY ORDER COUNT
    // ======================================
    const topCustomersResult = await pool.query(`
      SELECT
        u.id,
        u.name,
        u.email,
        u.avatar_url,
        COUNT(o.id)::INTEGER AS total_orders

      FROM users u

      INNER JOIN orders o
        ON o.user_id = u.id

      WHERE u.role = 'customer'

      GROUP BY u.id

      ORDER BY total_orders DESC, u.created_at DESC

      LIMIT 5
    `);

    // ======================================
    // CUSTOMER STATUS DISTRIBUTION
    // ======================================
    const statusResult = await pool.query(`
      SELECT
        COUNT(*)::INTEGER AS total_customers,

        COUNT(*) FILTER (
          WHERE is_active = TRUE
        )::INTEGER AS active_customers,

        COUNT(*) FILTER (
          WHERE is_active = FALSE
        )::INTEGER AS inactive_customers

      FROM users

      WHERE role = 'customer'
    `);

    // ======================================
    // NEW CUSTOMERS THIS MONTH
    // AND PREVIOUS MONTH
    // ======================================
    const monthlySummaryResult = await pool.query(`
      SELECT
        COUNT(*) FILTER (
          WHERE created_at >= date_trunc('month', CURRENT_DATE)
            AND created_at < date_trunc('month', CURRENT_DATE)
              + INTERVAL '1 month'
        )::INTEGER AS new_this_month,

        COUNT(*) FILTER (
          WHERE created_at >= date_trunc('month', CURRENT_DATE)
              - INTERVAL '1 month'
            AND created_at < date_trunc('month', CURRENT_DATE)
        )::INTEGER AS new_last_month

      FROM users

      WHERE role = 'customer'
    `);

    return res.status(200).json({
      success: true,

      analytics: {
        period: months,

        monthly_growth: growthResult.rows,

        top_customers: topCustomersResult.rows,

        status_distribution: statusResult.rows[0],

        summary: monthlySummaryResult.rows[0],
      },
    });
  } catch (error) {
    console.error("Get customer analytics error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve customer analytics.",
    });
  }
};

// ==========================================
// GET ALL CUSTOMERS
// SEARCH + FILTER + SORTING + PAGINATION
// ==========================================
const getAllCustomers = async (req, res) => {
  try {
    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim()
        : "";

    const status =
      typeof req.query.status === "string"
        ? req.query.status
        : "all";

    // Pagination
    const requestedPage = Math.max(
      1,
      Number.parseInt(req.query.page, 10) || 1
    );

    const parsedLimit = Number.parseInt(req.query.limit, 10) || 10;

    const limit = Math.min(Math.max(parsedLimit, 1), 100);

    // Sorting whitelist to prevent SQL injection
    const allowedSortColumns = {
      name: "u.name",
      created_at: "u.created_at",
      total_orders: "total_orders",
    };

    const sortBy =
      allowedSortColumns[req.query.sortBy]
        ? req.query.sortBy
        : "created_at";

    const sortOrder =
      typeof req.query.sortOrder === "string" &&
      req.query.sortOrder.toLowerCase() === "asc"
        ? "ASC"
        : "DESC";

    const sortColumn = allowedSortColumns[sortBy];

    // Build filters
    const values = [];
    const conditions = ["u.role = 'customer'"];

    if (search) {
      values.push(`%${search}%`);

      conditions.push(`
        (
          u.name ILIKE $${values.length}
          OR u.email ILIKE $${values.length}
        )
      `);
    }

    if (status === "active") {
      conditions.push("u.is_active = TRUE");
    } else if (status === "inactive") {
      conditions.push("u.is_active = FALSE");
    }

    const whereClause = conditions.join(" AND ");

    // Count filtered customers
    const countResult = await pool.query(
      `
      SELECT COUNT(*)::INTEGER AS total
      FROM users u
      WHERE ${whereClause}
      `,
      values
    );

    const total = countResult.rows[0].total;

    // Calculate pagination
    const totalPages = Math.ceil(total / limit);

    const page =
      totalPages > 0
        ? Math.min(requestedPage, totalPages)
        : 1;

    const offset = (page - 1) * limit;

    // Fetch customers for the requested page
    const result = await pool.query(
      `
      SELECT
        u.id,
        u.name,
        u.email,
        u.avatar_url,
        u.is_active,
        u.created_at,

        COUNT(DISTINCT o.id)::INTEGER AS total_orders

      FROM users u

      LEFT JOIN orders o
        ON o.user_id = u.id

      WHERE ${whereClause}

      GROUP BY u.id

      ORDER BY ${sortColumn} ${sortOrder}, u.id DESC

      LIMIT $${values.length + 1}
      OFFSET $${values.length + 2}
      `,
      [...values, limit, offset]
    );

    return res.status(200).json({
      success: true,
      total,
      customers: result.rows,
      pagination: {
        currentPage: page,
        totalPages,
        limit,
        totalCustomers: total,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
      sorting: {
        sortBy,
        sortOrder: sortOrder.toLowerCase(),
      },
    });
  } catch (error) {
    console.error("Get all customers error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve customers.",
    });
  }
};

// ==========================================
// GET CUSTOMER DETAIL
// ==========================================
const getCustomerById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID.",
      });
    }

    const customerResult = await pool.query(
      `
      SELECT
        id,
        name,
        email,
        avatar_url,
        is_active,
        created_at,
        updated_at
      FROM users
      WHERE id = $1
        AND role = 'customer'
      `,
      [id]
    );

    if (customerResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Customer not found.",
      });
    }

    const ordersResult = await pool.query(
      `
      SELECT
        o.id,
        o.order_number,
        o.subtotal,
        o.shipping_fee,
        o.total,
        o.currency,
        o.delivery_method,
        o.shipping_status,
        o.order_status,
        o.payment_status,
        o.created_at,

        COALESCE(
          (
            SELECT SUM(oi.quantity)::INTEGER
            FROM order_items oi
            WHERE oi.order_id = o.id
          ),
          0
        ) AS total_items

      FROM orders o

      WHERE o.user_id = $1

      ORDER BY o.created_at DESC
      `,
      [id]
    );

    return res.status(200).json({
      success: true,
      customer: customerResult.rows[0],
      total_orders: ordersResult.rows.length,
      orders: ordersResult.rows,
    });
  } catch (error) {
    console.error("Get customer detail error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve customer details.",
    });
  }
};

// ==========================================
// UPDATE CUSTOMER ACCOUNT STATUS
// ==========================================
const updateCustomerStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body;

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer ID.",
      });
    }

    if (typeof is_active !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "is_active must be true or false.",
      });
    }

    const result = await pool.query(
      `
      UPDATE users
      SET
        is_active = $1,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
        AND role = 'customer'
      RETURNING
        id,
        name,
        email,
        avatar_url,
        is_active,
        created_at,
        updated_at
      `,
      [is_active, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Customer not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: is_active
        ? "Customer account activated successfully."
        : "Customer account deactivated successfully.",
      customer: result.rows[0],
    });
  } catch (error) {
    console.error("Update customer status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update customer status.",
    });
  }
};

// ==========================================
// EXPORT CONTROLLERS
// ==========================================
module.exports = {
  getCustomerStats,
  getCustomerAnalytics,
  getAllCustomers,
  getCustomerById,
  updateCustomerStatus,
};
