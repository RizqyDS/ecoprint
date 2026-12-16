const pool = require("../config/database");

// Generate slug from product name
const generateSlug = (name) => {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
};

// GET /api/products
// Get all active products
const getProducts = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT *
       FROM products
       WHERE is_active = TRUE
       ORDER BY created_at DESC`
    );

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      products: result.rows,
    });
  } catch (error) {
    console.error("Get products error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve products.",
    });
  }
};

// Get all products for Admin (including inactive products)
const getAllProducts = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT *
       FROM products
       ORDER BY created_at DESC`
    );

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      products: result.rows,
    });
  } catch (error) {
    console.error("Get all products error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve products.",
    });
  }
};

// GET /api/products/:id
// Get product detail
const getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const result = await pool.query(
      `SELECT *
       FROM products
       WHERE id = $1 AND is_active = TRUE`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    return res.status(200).json({
      success: true,
      product: result.rows[0],
    });
  } catch (error) {
    console.error("Get product detail error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve product.",
    });
  }
};

// POST /api/products
// Create product
const createProduct = async (req, res) => {
  try {
    const {
      name,
      description = null,
      price,
      stock,
      category,
      material = null,
      image_url = null,
      is_featured = false,
    } = req.body;

    if (
      !name ||
      !category ||
      price === undefined ||
      stock === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, category, price, and stock are required.",
      });
    }

    if (
      !Number.isFinite(Number(price)) ||
      Number(price) < 0 ||
      !Number.isInteger(Number(stock)) ||
      Number(stock) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid price or stock value.",
      });
    }

    if (typeof is_featured !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "is_featured must be a boolean.",
      });
    }

    const slug = generateSlug(name);

    if (!slug) {
      return res.status(400).json({
        success: false,
        message: "Invalid product name.",
      });
    }

    const result = await pool.query(
      `INSERT INTO products (
        name,
        slug,
        description,
        price,
        stock,
        category,
        material,
        image_url,
        is_featured
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *`,
      [
        name.trim(),
        slug,
        description,
        Number(price),
        Number(stock),
        category.trim(),
        material,
        image_url,
        is_featured,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "Product created successfully.",
      product: result.rows[0],
    });
  } catch (error) {
    console.error("Create product error:", error.message);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "A product with this name already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create product.",
    });
  }
};

// PUT /api/products/:id
// Update product
const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      name,
      description = null,
      price,
      stock,
      category,
      material = null,
      image_url = null,
      is_active = true,
      is_featured = false,
    } = req.body;

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    if (
      !name ||
      !category ||
      price === undefined ||
      stock === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, category, price, and stock are required.",
      });
    }

    if (
      !Number.isFinite(Number(price)) ||
      Number(price) < 0 ||
      !Number.isInteger(Number(stock)) ||
      Number(stock) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid price or stock value.",
      });
    }

    if (
      typeof is_active !== "boolean" ||
      typeof is_featured !== "boolean"
    ) {
      return res.status(400).json({
        success: false,
        message: "Product status values must be boolean.",
      });
    }

    const slug = generateSlug(name);

    if (!slug) {
      return res.status(400).json({
        success: false,
        message: "Invalid product name.",
      });
    }

    const result = await pool.query(
      `UPDATE products
       SET
         name = $1,
         slug = $2,
         description = $3,
         price = $4,
         stock = $5,
         category = $6,
         material = $7,
         image_url = $8,
         is_active = $9,
         is_featured = $10,
         updated_at = NOW()
       WHERE id = $11
       RETURNING *`,
      [
        name.trim(),
        slug,
        description,
        Number(price),
        Number(stock),
        category.trim(),
        material,
        image_url,
        is_active,
        is_featured,
        id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product updated successfully.",
      product: result.rows[0],
    });
  } catch (error) {
    console.error("Update product error:", error.message);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "A product with this name already exists.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update product.",
    });
  }
};

// DELETE /api/products/:id
// Soft delete product
const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const result = await pool.query(
      `UPDATE products
       SET is_active = FALSE,
           updated_at = NOW()
       WHERE id = $1 AND is_active = TRUE
       RETURNING id`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found or already deleted.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product deleted successfully.",
    });
  } catch (error) {
    console.error("Delete product error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to delete product.",
    });
  }
};

// POST /api/products/:id/restore
// Restore soft-deleted product
const restoreProduct = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    const result = await pool.query(
      `UPDATE products
       SET is_active = TRUE,
           updated_at = NOW()
       WHERE id = $1
         AND is_active = FALSE
       RETURNING *`,
      [id]
    );

    if (result.rowCount === 0) {
      const existingProduct = await pool.query(
        "SELECT id FROM products WHERE id = $1",
        [id]
      );

      if (existingProduct.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "Product not found.",
        });
      }

      return res.status(400).json({
        success: false,
        message: "Product is already active.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product restored successfully.",
      product: result.rows[0],
    });
  } catch (error) {
    console.error("Restore product error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to restore product.",
    });
  }
};

module.exports = {
  getProducts,
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  restoreProduct,
};