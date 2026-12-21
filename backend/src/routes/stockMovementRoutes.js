const express = require("express");
const router = express.Router();

const {
  getAllStockMovements,
} = require("../controllers/stockMovementController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// ==========================================
// ADMIN ROUTES
// ==========================================

// Get all stock movements
router.get(
  "/",
  authenticateToken,
  authorizeRoles("owner", "admin"),
  getAllStockMovements
);

module.exports = router;