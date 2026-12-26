const pool = require("../config/database");

// ============================================
// GET: Ambil semua wishlist customer
// ============================================
const getMyWishlist = async (req, res) => {
  try {
    const customerId = req.user.id;

    const result = await pool.query(
      `SELECT
          w.id AS wishlist_id,
          w.created_at AS added_at,
          p.*
       FROM wishlists w
       JOIN products p ON p.id = w.product_id
       WHERE w.customer_id = $1
       ORDER BY w.created_at DESC`,
      [customerId]
    );

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      wishlist: result.rows,
    });
  } catch (error) {
    console.error("Get wishlist error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch your wishlist.",
    });
  }
};

// ============================================
// POST: Tambahkan produk ke wishlist
// ============================================
const addToWishlist = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { product_id } = req.body;

    if (!product_id || !/^\d+$/.test(String(product_id))) {
      return res.status(400).json({
        success: false,
        message: "A valid product ID is required.",
      });
    }

    // Pastikan produk tersedia dan aktif
    const product = await pool.query(
      `SELECT id
       FROM products
       WHERE id = $1
       AND is_active = true`,
      [product_id]
    );

    if (product.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found or unavailable.",
      });
    }

    // Tambahkan wishlist tanpa membuat duplikat
    const result = await pool.query(
      `INSERT INTO wishlists (customer_id, product_id)
       VALUES ($1, $2)
       ON CONFLICT (customer_id, product_id)
       DO NOTHING
       RETURNING id, customer_id, product_id, created_at`,
      [customerId, product_id]
    );

    if (result.rows.length === 0) {
      return res.status(200).json({
        success: true,
        already_exists: true,
        message: "Product is already in your wishlist.",
      });
    }

    return res.status(201).json({
      success: true,
      message: "Product added to wishlist successfully.",
      wishlist: result.rows[0],
    });
  } catch (error) {
    console.error("Add wishlist error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to add product to wishlist.",
    });
  }
};

// ============================================
// DELETE: Hapus produk dari wishlist
// ============================================
const removeFromWishlist = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { productId } = req.params;

    if (!/^\d+$/.test(String(productId))) {
      return res.status(400).json({
        success: false,
        message: "A valid product ID is required.",
      });
    }

    const result = await pool.query(
      `DELETE FROM wishlists
       WHERE customer_id = $1
       AND product_id = $2
       RETURNING id`,
      [customerId, productId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found in your wishlist.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Product removed from wishlist successfully.",
    });
  } catch (error) {
    console.error("Remove wishlist error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to remove product from wishlist.",
    });
  }
};

// ============================================
// GET: Periksa status wishlist produk
// ============================================
const checkWishlistStatus = async (req, res) => {
  try {
    const customerId = req.user.id;
    const { productId } = req.params;

    if (!/^\d+$/.test(String(productId))) {
      return res.status(400).json({
        success: false,
        message: "A valid product ID is required.",
      });
    }

    const result = await pool.query(
      `SELECT id
       FROM wishlists
       WHERE customer_id = $1
       AND product_id = $2`,
      [customerId, productId]
    );

    return res.status(200).json({
      success: true,
      is_favorite: result.rows.length > 0,
    });
  } catch (error) {
    console.error("Check wishlist error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to check wishlist status.",
    });
  }
};

// ============================================
// EXPORT CONTROLLERS
// ============================================
module.exports = {
  getMyWishlist,
  addToWishlist,
  removeFromWishlist,
  checkWishlistStatus,
};
