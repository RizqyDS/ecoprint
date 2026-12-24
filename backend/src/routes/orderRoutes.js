const express = require("express");
const router = express.Router();

const {
  createOrder,
  getAllOrders,
  getOrderById,
  getMyOrders,
  getMyOrderById,
  cancelMyOrder,
  updateOrderStatus,
} = require("../controllers/orderController");

const {
  authenticateToken,
  optionalAuthenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// ==========================================
// CHECKOUT
// ==========================================

// Guest and logged-in customer checkout
router.post("/", optionalAuthenticateToken, createOrder);

// ==========================================
// CUSTOMER ROUTES
// ==========================================

router.get(
  "/my-orders",
  authenticateToken,
  authorizeRoles("customer"),
  getMyOrders
);

router.get(
  "/my-orders/:id",
  authenticateToken,
  authorizeRoles("customer"),
  getMyOrderById
);

router.patch(
  "/my-orders/:id/cancel",
  authenticateToken,
  authorizeRoles("customer"),
  cancelMyOrder
);

// ==========================================
// ADMIN ROUTES
// ==========================================

router.get(
  "/admin/all",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  getAllOrders
);

router.get(
  "/admin/:id",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  getOrderById
);

router.patch(
  "/:id/status",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  updateOrderStatus
);

module.exports = router;
