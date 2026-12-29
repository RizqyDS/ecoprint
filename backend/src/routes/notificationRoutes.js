const express = require("express");
const router = express.Router();

const {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
} = require("../controllers/notificationController");

const {
  authenticateToken,
} = require("../middleware/authMiddleware");

// Semua endpoint notifikasi membutuhkan login
router.use(authenticateToken);

// GET notifications
router.get("/", getNotifications);

// GET unread count
router.get("/unread-count", getUnreadNotificationCount);

// MARK ALL as read
router.patch("/read-all", markAllNotificationsAsRead);

// MARK ONE as read
router.patch("/:id/read", markNotificationAsRead);

// DELETE notification
router.delete("/:id", deleteNotification);

module.exports = router;
