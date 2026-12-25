const express = require("express");
const router = express.Router();

const {
  login,
  registerCustomer,
  getMe,
  forgotPassword,
  resetPassword,
  changePassword,
  uploadAvatar,
  removeAvatar,
  updateProfile,
} = require("../controllers/authController");

const upload = require("../middleware/uploadMiddleware");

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

// Update customer profile
router.put(
  "/profile",
  authenticateToken,
  authorizeRoles("customer"),
  updateProfile
);

// Upload or replace customer avatar
router.post(
  "/avatar",
  authenticateToken,
  authorizeRoles("customer"),
  upload.single("avatar"),
  uploadAvatar
);

// Remove customer avatar
router.delete(
  "/avatar",
  authenticateToken,
  authorizeRoles("customer"),
  removeAvatar
);

// Forgot password
router.post("/forgot-password", forgotPassword);

// Reset password
router.post("/reset-password", resetPassword);

// Change password
router.put(
  "/change-password",
  authenticateToken,
  authorizeRoles("customer"),
  changePassword
);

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
