const pool = require("../config/database");

// ==========================================
// GET ALL STOCK MOVEMENTS
// ==========================================

const getAllStockMovements = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      movement_type,
      product_id,
      search,
    } = req.query;

    const currentPage = Math.max(parseInt(page, 10) || 1, 1);
    const perPage = Math.min(
      Math.max(parseInt(limit, 10) || 10, 1),
      100
    );

    const offset = (currentPage - 1) * perPage;

    const conditions = [];
    const values = [];

    // Filter by movement type
    if (movement_type) {
      const allowedTypes = ["in", "out", "adjustment"];

      if (!allowedTypes.includes(movement_type)) {
        return res.status(400).json({
          success: false,
          message: "Invalid movement type.",
        });
      }

      values.push(movement_type);
      conditions.push(`movement_type = $${values.length}`);
    }

    // Filter by product ID
    if (product_id) {
      if (!/^\d+$/.test(product_id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid product ID.",
        });
      }

      values.push(product_id);
      conditions.push(`product_id = $${values.length}`);
    }

    // Search product name or note
    if (search && search.trim()) {
      values.push(`%${search.trim()}%`);

      conditions.push(`
        (
          product_name ILIKE $${values.length}
          OR note ILIKE $${values.length}
          OR reference_id::TEXT ILIKE $${values.length}
        )
      `);
    }

    const whereClause = conditions.length
      ? `WHERE ${conditions.join(" AND ")}`
      : "";

    // Get total records
    const countResult = await pool.query(
      `
        SELECT COUNT(*) AS total
        FROM stock_movements
        ${whereClause}
      `,
      values
    );

    const total = Number(countResult.rows[0].total);

    // Get stock movement records
    const dataValues = [...values, perPage, offset];

    const result = await pool.query(
      `
        SELECT
          id,
          product_id,
          product_name,
          movement_type,
          quantity,
          stock_before,
          stock_after,
          reference_type,
          reference_id,
          note,
          created_at
        FROM stock_movements
        ${whereClause}
        ORDER BY created_at DESC, id DESC
        LIMIT $${dataValues.length - 1}
        OFFSET $${dataValues.length}
      `,
      dataValues
    );

    return res.status(200).json({
      success: true,
      movements: result.rows,
      pagination: {
        total,
        page: currentPage,
        limit: perPage,
        totalPages: Math.ceil(total / perPage),
      },
    });
  } catch (error) {
    console.error("Get stock movements error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve stock movements.",
    });
  }
};

module.exports = {
  getAllStockMovements,
};