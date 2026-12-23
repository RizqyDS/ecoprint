const express = require("express");
const router = express.Router();

const {
  login,
  registerCustomer,
  getMe,
  forgotPassword,
  resetPassword,
} = require("../controllers/authController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// Customer Registration
router.post("/register", registerCustomer);

// Login
router.post("/login", login);

// Get current user
router.get("/me", authenticateToken, getMe);

// Forgot password
router.post("/forgot-password", forgotPassword);

// Reset password
router.post("/reset-password", resetPassword);

// Owner only
router.get(
  "/owner-only",
  authenticateToken,
  authorizeRoles("owner"),
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "Welcome, Owner! You have full access.",
      user: req.user,
    });
  }
);

module.exports = router;
