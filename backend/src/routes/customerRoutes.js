const express = require("express");
const router = express.Router();

const {
  getCustomerStats,
  getCustomerAnalytics,
  getAllCustomers,
  getCustomerById,
  updateCustomerStatus,
} = require("../controllers/customerController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// Semua endpoint hanya untuk owner dan admin
router.use(authenticateToken);
router.use(authorizeRoles("owner", "admin"));

// Customer statistics
router.get("/stats", getCustomerStats);

// Customer analytics
router.get("/analytics", getCustomerAnalytics);

// Customer list
router.get("/", getAllCustomers);

// Customer detail
router.get("/:id", getCustomerById);

// Activate / deactivate customer
router.patch("/:id/status", updateCustomerStatus);

module.exports = router;
