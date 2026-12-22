const express = require("express");
const router = express.Router();
const multer = require("multer");

const {
  getProducts,
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  restoreProduct,
  adjustProductStock,
  getInventoryOverview,
} = require("../controllers/productController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const upload = require("../middleware/uploadMiddleware");

// Public routes
router.get("/", getProducts);

// Admin routes
router.get(
  "/admin/all",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  getAllProducts
);

// Inventory overview
router.get(
  "/admin/inventory-overview",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  getInventoryOverview
);

// Manual stock adjustment
router.post(
  "/:id/stock-adjustment",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  adjustProductStock
);

// Restore product
router.patch(
  "/:id/restore",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  restoreProduct
);

// Public product detail
router.get("/:id", getProductById);

// Create product with up to 5 images
router.post(
  "/",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  upload.array("images", 5),
  createProduct
);

// Update product with up to 5 images
router.put(
  "/:id",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  upload.array("images", 5),
  updateProduct
);

// Delete product (soft delete)
router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  deleteProduct
);

// Handle upload errors
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        message: "Each image must not exceed 5 MB.",
      });
    }

    if (
      error.code === "LIMIT_FILE_COUNT" ||
      error.code === "LIMIT_UNEXPECTED_FILE"
    ) {
      return res.status(400).json({
        success: false,
        message: "You can upload a maximum of 5 images.",
      });
    }
  }

  if (
    error.message ===
    "Only JPG, PNG, and WEBP images are allowed."
  ) {
    return res.status(400).json({
      success: false,
      message: error.message,
    });
  }

  return next(error);
});

module.exports = router;