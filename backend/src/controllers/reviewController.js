
const pool = require("../config/database");

// GET: Ulasan produk yang sudah disetujui
const getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params;

    const result = await pool.query(
      `SELECT
          r.id,
          r.product_id,
          r.customer_id,
          r.rating,
          r.comment,
          r.created_at,
          u.name AS customer_name,
          u.avatar_url AS customer_avatar
       FROM product_reviews r
       JOIN users u ON u.id = r.customer_id
       WHERE r.product_id = $1
         AND r.status = 'approved'
       ORDER BY r.created_at DESC`,
      [productId]
    );

    const summary = await pool.query(
      `SELECT
          COUNT(*)::int AS total_reviews,
          COALESCE(ROUND(AVG(rating), 1), 0) AS average_rating
       FROM product_reviews
       WHERE product_id = $1
         AND status = 'approved'`,
      [productId]
    );

    return res.status(200).json({
      success: true,
      summary: summary.rows[0],
      reviews: result.rows,
    });
  } catch (error) {
    console.error("Get product reviews error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch product reviews.",
    });
  }
};

// GET: Ulasan milik customer yang login
const getMyReviews = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
          r.id,
          r.product_id,
          r.rating,
          r.comment,
          r.status,
          r.created_at,
          r.updated_at,
          p.name AS product_name,
          p.slug AS product_slug,
          (
            SELECT pi.image_url
            FROM product_images pi
            WHERE pi.product_id = p.id
            ORDER BY pi.id ASC
            LIMIT 1
          ) AS product_image
       FROM product_reviews r
       JOIN products p ON p.id = r.product_id
       WHERE r.customer_id = $1
       ORDER BY r.created_at DESC`,
      [req.user.id]
    );

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      reviews: result.rows,
    });
  } catch (error) {
    console.error("Get my reviews error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch your reviews.",
    });
  }
};

// POST: Customer menambahkan ulasan
const createReview = async (req, res) => {
  try {
    const { product_id, rating, comment } = req.body;
    const customerId = req.user.id;

    const productId = Number(product_id);
    const reviewRating = Number(rating);

    if (!Number.isInteger(productId) || productId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID.",
      });
    }

    if (!Number.isInteger(reviewRating) ||
        reviewRating < 1 ||
        reviewRating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5.",
      });
    }

    if (
      comment !== undefined &&
      comment !== null &&
      typeof comment !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Comment must be text.",
      });
    }

    const cleanComment = comment?.trim() || null;

    if (cleanComment && cleanComment.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Comment cannot exceed 2000 characters.",
      });
    }

    const product = await pool.query(
      `SELECT id FROM products
       WHERE id = $1 AND is_active = true`,
      [productId]
    );

    if (product.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Product not found.",
      });
    }

    // Pastikan customer pernah membeli produk ini
    const purchase = await pool.query(
      `SELECT oi.id
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE o.user_id = $1
         AND oi.product_id = $2
         AND o.order_status = 'completed'
       LIMIT 1`,
      [customerId, productId]
    );

    if (purchase.rows.length === 0) {
      return res.status(403).json({
        success: false,
        message: "You can only review products you have purchased and received.",
      });
    }

    const existing = await pool.query(
      `SELECT id FROM product_reviews
       WHERE customer_id = $1 AND product_id = $2`,
      [customerId, productId]
    );

    if (existing.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: "You have already reviewed this product.",
      });
    }

    const result = await pool.query(
      `INSERT INTO product_reviews
        (product_id, customer_id, rating, comment, status)
       VALUES ($1, $2, $3, $4, 'approved')
       RETURNING *`,
      [productId, customerId, reviewRating, cleanComment]
    );

    return res.status(201).json({
      success: true,
      message: "Review submitted successfully.",
      review: result.rows[0],
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "You have already reviewed this product.",
      });
    }

    console.error("Create review error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to submit review.",
    });
  }
};

// PUT: Customer mengedit ulasannya sendiri
const updateReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { rating, comment } = req.body;

    const reviewRating = Number(rating);

    if (!Number.isInteger(reviewRating) ||
        reviewRating < 1 ||
        reviewRating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5.",
      });
    }

    if (
      comment !== undefined &&
      comment !== null &&
      typeof comment !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Comment must be text.",
      });
    }

    const cleanComment = comment?.trim() || null;

    if (cleanComment && cleanComment.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Comment cannot exceed 2000 characters.",
      });
    }

    const result = await pool.query(
      `UPDATE product_reviews
       SET rating = $1,
           comment = $2,
           status = 'pending',
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3 AND customer_id = $4
       RETURNING *`,
      [reviewRating, cleanComment, reviewId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Review not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Review updated and submitted for moderation.",
      review: result.rows[0],
    });
  } catch (error) {
    console.error("Update review error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update review.",
    });
  }
};

// DELETE: Customer menghapus ulasannya sendiri
const deleteReview = async (req, res) => {
  try {
    const { reviewId } = req.params;

    const result = await pool.query(
      `DELETE FROM product_reviews
       WHERE id = $1 AND customer_id = $2
       RETURNING id`,
      [reviewId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Review not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Review deleted successfully.",
    });
  } catch (error) {
    console.error("Delete review error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete review.",
    });
  }
};

// GET: Admin melihat semua ulasan
const getAllReviews = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
          r.*,
          u.name AS customer_name,
          u.email AS customer_email,
          p.name AS product_name,
          p.slug AS product_slug
       FROM product_reviews r
       JOIN users u ON u.id = r.customer_id
       JOIN products p ON p.id = r.product_id
       ORDER BY r.created_at DESC`
    );

    return res.status(200).json({
      success: true,
      count: result.rows.length,
      reviews: result.rows,
    });
  } catch (error) {
    console.error("Get all reviews error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch reviews.",
    });
  }
};

// PATCH: Admin mengubah status moderasi
const updateReviewStatus = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { status } = req.body;

    const allowedStatuses = ["pending", "approved", "rejected"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review status.",
      });
    }

    const result = await pool.query(
      `UPDATE product_reviews
       SET status = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING *`,
      [status, reviewId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Review not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Review status updated successfully.",
      review: result.rows[0],
    });
  } catch (error) {
    console.error("Update review status error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update review status.",
    });
  }
};

module.exports = {
  getProductReviews,
  getMyReviews,
  createReview,
  updateReview,
  deleteReview,
  getAllReviews,
  updateReviewStatus,
};
