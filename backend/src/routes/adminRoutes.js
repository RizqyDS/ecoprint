const express = require("express");
const router = express.Router();

const { createAdmin } = require("../controllers/adminController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// Only Owner can create Admin accounts
router.post(
  "/users",
  authenticateToken,
  authorizeRoles("owner"),
  createAdmin
);

module.exports = router;