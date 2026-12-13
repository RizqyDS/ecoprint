const express = require("express");
const router = express.Router();

const {
  login,
  getMe,
} = require("../controllers/authController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// Login
router.post("/login", login);

// Get current logged-in user
router.get("/me", authenticateToken, getMe);

// Owner-only route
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