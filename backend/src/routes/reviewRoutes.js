const express = require("express");
const router = express.Router();

const {
  getProductReviews,
  getMyReviews,
  createReview,
  updateReview,
  deleteReview,
  getAllReviews,
  updateReviewStatus,
} = require("../controllers/reviewController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// Public: melihat ulasan produk
router.get("/product/:productId", getProductReviews);

// Customer routes
router.get(
  "/my-reviews",
  authenticateToken,
  authorizeRoles("customer"),
  getMyReviews
);

router.post(
  "/",
  authenticateToken,
  authorizeRoles("customer"),
  createReview
);

router.put(
  "/:reviewId",
  authenticateToken,
  authorizeRoles("customer"),
  updateReview
);

router.delete(
  "/:reviewId",
  authenticateToken,
  authorizeRoles("customer"),
  deleteReview
);

// Admin routes
router.get(
  "/admin/all",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  getAllReviews
);

router.patch(
  "/admin/:reviewId/status",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  updateReviewStatus
);

module.exports = router;