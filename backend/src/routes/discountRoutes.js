const express = require("express");
const router = express.Router();

const {
  getAllDiscounts,
  getActiveDiscounts,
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
// PUBLIC ROUTES
// ==========================================

router.post("/validate", validateDiscount);
router.get("/active", getActiveDiscounts);

// ==========================================
// ADMIN ROUTES
// ==========================================

router.use(authenticateToken);
router.use(authorizeRoles("owner", "admin"));

router.get("/", getAllDiscounts);
router.post("/", createDiscount);
router.put("/:id", updateDiscount);
router.delete("/:id", deleteDiscount);
router.patch("/:id/toggle-status", toggleDiscountStatus);

module.exports = router;
