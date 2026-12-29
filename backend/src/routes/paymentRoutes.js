const express = require("express");
const router = express.Router();

const {
  createPayment,
  getPaymentStatus,
  getPaymentFinish,
  redirectPaymentFinish,
  handleMidtransNotification,
} = require("../controllers/paymentController");

const {
  authenticateToken,
  optionalAuthenticateToken,
} = require("../middleware/authMiddleware");

// Midtrans notification webhook (public)
router.post("/notification", handleMidtransNotification);

// Create payment session
router.post("/create", optionalAuthenticateToken, createPayment);

// Check payment status
router.get("/status/:orderId", optionalAuthenticateToken, getPaymentStatus);

// Payment finish redirect
router.get("/finish-redirect", redirectPaymentFinish);

// Get payment finish details
router.get("/finish/:midtransOrderId", getPaymentFinish);

module.exports = router;