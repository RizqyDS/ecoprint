const express = require("express");
const router = express.Router();

const {
  getAllDiscounts,
  createDiscount,
  updateDiscount,
  deleteDiscount,
  toggleDiscountStatus,
  validateDiscount,
} = require("../controllers/discountController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// ==========================================
// PUBLIC ROUTE
// Bisa digunakan customer tanpa autentikasi
// ==========================================

router.post("/validate", validateDiscount);

// ==========================================
// ADMIN ROUTES
// Hanya owner dan admin
// ==========================================

router.use(authenticateToken);
router.use(authorizeRoles("owner", "admin"));

router.get("/", getAllDiscounts);
router.post("/", createDiscount);
router.put("/:id", updateDiscount);
router.delete("/:id", deleteDiscount);
router.patch("/:id/toggle-status", toggleDiscountStatus);

module.exports = router;
