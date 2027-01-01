const pool = require("../config/database");

// ==========================================
// HELPER: VALIDASI DATA DISKON
// ==========================================

const validateDiscountData = (data) => {
  const {
    code,
    discount_type,
    discount_value,
    min_purchase,
    max_discount,
    usage_limit,
    starts_at,
    expires_at,
  } = data;

  if (!code || !String(code).trim()) {
    return "Discount code is required.";
  }

  const normalizedCode = String(code).trim().toUpperCase();

  if (!/^[A-Z0-9_-]+$/.test(normalizedCode)) {
    return "Discount code may only contain letters, numbers, hyphens, and underscores.";
  }

  if (!["percentage", "fixed"].includes(discount_type)) {
    return "Invalid discount type.";
  }

  const value = Number(discount_value);

  if (!Number.isFinite(value) || value <= 0) {
    return "Discount value must be greater than zero.";
  }

  if (discount_type === "percentage" && value > 100) {
    return "Percentage discount cannot exceed 100%.";
  }

  if (
    min_purchase !== undefined &&
    (!Number.isFinite(Number(min_purchase)) || Number(min_purchase) < 0)
  ) {
    return "Minimum purchase must be zero or greater.";
  }

  if (
    max_discount !== undefined &&
    max_discount !== null &&
    max_discount !== "" &&
    (!Number.isFinite(Number(max_discount)) || Number(max_discount) <= 0)
  ) {
    return "Maximum discount must be greater than zero.";
  }

  if (
    discount_type === "fixed" &&
    max_discount !== undefined &&
    max_discount !== null &&
    max_discount !== ""
  ) {
    return "Maximum discount is only available for percentage discounts.";
  }

  if (
    usage_limit !== undefined &&
    usage_limit !== null &&
    usage_limit !== "" &&
    (!Number.isInteger(Number(usage_limit)) || Number(usage_limit) <= 0)
  ) {
    return "Usage limit must be a positive integer or empty.";
  }

  if (!starts_at || Number.isNaN(new Date(starts_at).getTime())) {
    return "A valid start date is required.";
  }

  if (
    expires_at &&
    Number.isNaN(new Date(expires_at).getTime())
  ) {
    return "Invalid expiration date.";
  }

  if (
    expires_at &&
    new Date(expires_at) <= new Date(starts_at)
  ) {
    return "Expiration date must be later than the start date.";
  }

  return null;
};

// ==========================================
// GET ALL DISCOUNTS
// ==========================================

const getAllDiscounts = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM discounts
      ORDER BY created_at DESC
    `);

    return res.status(200).json({
      success: true,
      total: result.rows.length,
      discounts: result.rows,
    });
  } catch (error) {
    console.error("Get discounts error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve discounts.",
    });
  }
};

// ==========================================
// CREATE DISCOUNT
// ==========================================

const createDiscount = async (req, res) => {
  try {
    const {
      code,
      description,
      discount_type,
      discount_value,
      min_purchase = 0,
      max_discount = null,
      usage_limit = null,
      starts_at,
      expires_at = null,
      is_active = true,
    } = req.body;

    const validationError = validateDiscountData(req.body);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const normalizedCode = String(code).trim().toUpperCase();

    const result = await pool.query(
      `
      INSERT INTO discounts (
        code,
        description,
        discount_type,
        discount_value,
        min_purchase,
        max_discount,
        usage_limit,
        starts_at,
        expires_at,
        is_active
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
      `,
      [
        normalizedCode,
        description || null,
        discount_type,
        Number(discount_value),
        Number(min_purchase),
        max_discount === null || max_discount === ""
          ? null
          : Number(max_discount),
        usage_limit === null || usage_limit === ""
          ? null
          : Number(usage_limit),
        starts_at,
        expires_at || null,
        is_active !== false,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Discount created successfully.",
      discount: result.rows[0],
    });
  } catch (error) {
    console.error("Create discount error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Discount code already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create discount.",
    });
  }
};

// ==========================================
// UPDATE DISCOUNT
// ==========================================

const updateDiscount = async (req, res) => {
  try {
    const { id } = req.params;

    const existingResult = await pool.query(
      "SELECT * FROM discounts WHERE id = $1",
      [id]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Discount not found.",
      });
    }

    const existing = existingResult.rows[0];

    const data = {
      code: req.body.code ?? existing.code,
      description: req.body.description ?? existing.description,
      discount_type: req.body.discount_type ?? existing.discount_type,
      discount_value:
        req.body.discount_value ?? existing.discount_value,
      min_purchase:
        req.body.min_purchase ?? existing.min_purchase,
      max_discount:
        req.body.max_discount !== undefined
          ? req.body.max_discount
          : existing.max_discount,
      usage_limit:
        req.body.usage_limit !== undefined
          ? req.body.usage_limit
          : existing.usage_limit,
      starts_at: req.body.starts_at ?? existing.starts_at,
      expires_at:
        req.body.expires_at !== undefined
          ? req.body.expires_at
          : existing.expires_at,
      is_active: req.body.is_active ?? existing.is_active,
    };

    const validationError = validateDiscountData(data);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const normalizedCode = String(data.code).trim().toUpperCase();

    const result = await pool.query(
      `
      UPDATE discounts
      SET
        code = $1,
        description = $2,
        discount_type = $3,
        discount_value = $4,
        min_purchase = $5,
        max_discount = $6,
        usage_limit = $7,
        starts_at = $8,
        expires_at = $9,
        is_active = $10,
        updated_at = NOW()
      WHERE id = $11
      RETURNING *
      `,
      [
        normalizedCode,
        data.description || null,
        data.discount_type,
        Number(data.discount_value),
        Number(data.min_purchase),
        data.max_discount === null || data.max_discount === ""
          ? null
          : Number(data.max_discount),
        data.usage_limit === null || data.usage_limit === ""
          ? null
          : Number(data.usage_limit),
        data.starts_at,
        data.expires_at || null,
        data.is_active !== false,
        id,
      ]
    );

    return res.status(200).json({
      success: true,
      message: "Discount updated successfully.",
      discount: result.rows[0],
    });
  } catch (error) {
    console.error("Update discount error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Discount code already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update discount.",
    });
  }
};

// ==========================================
// DELETE DISCOUNT
// ==========================================

const deleteDiscount = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      DELETE FROM discounts
      WHERE id = $1
      RETURNING id
      `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Discount not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Discount deleted successfully.",
    });
  } catch (error) {
    console.error("Delete discount error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete discount.",
    });
  }
};

// ==========================================
// TOGGLE DISCOUNT STATUS
// ==========================================

const toggleDiscountStatus = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      UPDATE discounts
      SET
        is_active = NOT is_active,
        updated_at = NOW()
      WHERE id = $1
      RETURNING *
      `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Discount not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Discount status updated successfully.",
      discount: result.rows[0],
    });
  } catch (error) {
    console.error("Toggle discount status error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update discount status.",
    });
  }
};

// ==========================================
// VALIDATE DISCOUNT (PUBLIC CHECKOUT)
// ==========================================

const validateDiscount = async (req, res) => {
  try {
    const { code, subtotal } = req.body;

    if (!code || !String(code).trim()) {
      return res.status(400).json({
        success: false,
        message: "Discount code is required.",
      });
    }

    const orderSubtotal = Number(subtotal);

    if (
      !Number.isFinite(orderSubtotal) ||
      orderSubtotal <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid order subtotal.",
      });
    }

    const result = await pool.query(
      `
      SELECT *
      FROM discounts
      WHERE UPPER(code) = UPPER($1)
      LIMIT 1
      `,
      [String(code).trim()]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Discount code not found.",
      });
    }

    const discount = result.rows[0];

    if (!discount.is_active) {
      return res.status(400).json({
        success: false,
        message: "This discount code is inactive.",
      });
    }

    const now = new Date();

    if (new Date(discount.starts_at) > now) {
      return res.status(400).json({
        success: false,
        message: "This discount code is not available yet.",
      });
    }

    if (
      discount.expires_at &&
      new Date(discount.expires_at) <= now
    ) {
      return res.status(400).json({
        success: false,
        message: "This discount code has expired.",
      });
    }

    if (
      discount.usage_limit !== null &&
      Number(discount.usage_count) >= Number(discount.usage_limit)
    ) {
      return res.status(400).json({
        success: false,
        message: "This discount code has reached its usage limit.",
      });
    }

    if (orderSubtotal < Number(discount.min_purchase)) {
      return res.status(400).json({
        success: false,
        message: `Minimum purchase is Rp${Number(
          discount.min_purchase
        ).toLocaleString("id-ID")}.`,
      });
    }

    let discountAmount = 0;

    if (discount.discount_type === "percentage") {
      discountAmount =
        (orderSubtotal * Number(discount.discount_value)) / 100;

      if (discount.max_discount !== null) {
        discountAmount = Math.min(
          discountAmount,
          Number(discount.max_discount)
        );
      }
    } else if (discount.discount_type === "fixed") {
      discountAmount = Number(discount.discount_value);
    }

    discountAmount = Math.min(
      Math.max(discountAmount, 0),
      orderSubtotal
    );

    discountAmount = Math.round(discountAmount * 100) / 100;

    return res.status(200).json({
      success: true,
      message: "Discount code applied successfully.",
      discount: {
        id: discount.id,
        code: discount.code,
        discount_type: discount.discount_type,
        discount_value: Number(discount.discount_value),
      },
      subtotal: orderSubtotal,
      discount_amount: discountAmount,
      total: orderSubtotal - discountAmount,
    });
  } catch (error) {
    console.error("Validate discount error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to validate discount code.",
    });
  }
};


// ==========================================
// GET ACTIVE DISCOUNTS (PUBLIC TOPBAR)
// ==========================================

const getActiveDiscounts = async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT
        id,
        code,
        description,
        discount_type,
        discount_value,
        min_purchase,
        max_discount,
        starts_at,
        expires_at
      FROM discounts
      WHERE
        is_active = TRUE
        AND starts_at <= NOW()
        AND (expires_at IS NULL OR expires_at > NOW())
        AND (
          usage_limit IS NULL
          OR COALESCE(usage_count, 0) < usage_limit
        )
      ORDER BY created_at DESC
      `
    );

    return res.status(200).json({
      success: true,
      total: result.rows.length,
      discounts: result.rows,
    });
  } catch (error) {
    console.error("Get active discounts error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve active discounts.",
    });
  }
};


// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
  getAllDiscounts,
  getActiveDiscounts,
  createDiscount,
  updateDiscount,
  deleteDiscount,
  toggleDiscountStatus,
  validateDiscount,
};
