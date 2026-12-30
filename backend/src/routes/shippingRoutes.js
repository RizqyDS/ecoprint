const express = require("express");
const router = express.Router();

const {
  getAllShipments,
  getShipmentById,
  createShipment,
  updateShipment,
  updateShipmentStatus,
  getMyShipment,
} = require("../controllers/shippingController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// Semua endpoint membutuhkan login
router.use(authenticateToken);

// Customer: lihat pengiriman order miliknya
router.get(
  "/my-order/:orderId",
  authorizeRoles("customer"),
  getMyShipment
);

// Admin dan owner
router.use(authorizeRoles("admin", "owner"));

router.get("/", getAllShipments);
router.get("/:id", getShipmentById);
router.post("/", createShipment);
router.patch("/:id", updateShipment);
router.patch("/:id/status", updateShipmentStatus);

module.exports = router;
