const express = require("express");
const router = express.Router();

const {
  getProducts,
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  restoreProduct,
} = require("../controllers/productController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// Public routes
router.get("/", getProducts);

// Admin routes
router.get(
  "/admin/all",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  getAllProducts
);

// Public route by ID
router.get("/:id", getProductById);

// Owner and Admin routes
router.post(
  "/",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  createProduct
);

router.put(
  "/:id",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  updateProduct
);

router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  deleteProduct
);

router.patch(
  "/:id/restore",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  restoreProduct
);



module.exports = router;