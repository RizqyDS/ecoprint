const express = require("express");
const router = express.Router();

const {
  createOrder,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
} = require("../controllers/orderController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// ==========================================
// PUBLIC ROUTES
// ==========================================

router.post("/", createOrder);

// ==========================================
// ADMIN ROUTES
// ==========================================

// Get all orders
router.get(
  "/admin/all",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  getAllOrders
);

// Get order detail by ID
router.get(
  "/admin/:id",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  getOrderById
);

// Update order status (Owner/Admin)
router.patch(
  "/:id/status",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  updateOrderStatus
);

module.exports = router;
