const db = require("../config/database");

// ==========================================
// GET ALL NOTIFICATIONS
// ==========================================

const getNotifications = async (req, res) => {
  try {
    const userId = req.user.id;

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, parseInt(req.query.limit, 10) || 20)
    );

    const offset = (page - 1) * limit;

    const result = await db.query(
      `SELECT
          id,
          user_id,
          order_id,
          type,
          title,
          message,
          link,
          is_read,
          metadata,
          created_at,
          read_at
       FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC, id DESC
       LIMIT $2 OFFSET $3`,
      [userId, limit, offset]
    );

    const countResult = await db.query(
      `SELECT COUNT(*) AS total
       FROM notifications
       WHERE user_id = $1`,
      [userId]
    );

    const unreadResult = await db.query(
      `SELECT COUNT(*) AS unread_count
       FROM notifications
       WHERE user_id = $1
       AND is_read = FALSE`,
      [userId]
    );

    const total = Number(countResult.rows[0].total);

    res.status(200).json({
      success: true,
      notifications: result.rows,
      pagination: {
        page,
        limit,
        total,
        total_pages: Math.ceil(total / limit),
      },
      unread_count: Number(unreadResult.rows[0].unread_count),
    });
  } catch (error) {
    console.error("Get notifications error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve notifications.",
    });
  }
};


// ==========================================
// GET UNREAD NOTIFICATION COUNT
// ==========================================

const getUnreadNotificationCount = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await db.query(
      `SELECT COUNT(*) AS unread_count
       FROM notifications
       WHERE user_id = $1
       AND is_read = FALSE`,
      [userId]
    );

    res.status(200).json({
      success: true,
      unread_count: Number(result.rows[0].unread_count),
    });
  } catch (error) {
    console.error("Get unread notification count error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve unread notification count.",
    });
  }
};


// ==========================================
// MARK ONE NOTIFICATION AS READ
// ==========================================

const markNotificationAsRead = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    if (!/^\d+$/.test(id) || BigInt(id) <= 0n) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID.",
      });
    }

    const result = await db.query(
      `UPDATE notifications
       SET
          is_read = TRUE,
          read_at = COALESCE(read_at, NOW())
       WHERE id = $1
       AND user_id = $2
       RETURNING *`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Notification marked as read.",
      notification: result.rows[0],
    });
  } catch (error) {
    console.error("Mark notification as read error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update notification.",
    });
  }
};


// ==========================================
// MARK ALL NOTIFICATIONS AS READ
// ==========================================

const markAllNotificationsAsRead = async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await db.query(
      `UPDATE notifications
       SET
          is_read = TRUE,
          read_at = NOW()
       WHERE user_id = $1
       AND is_read = FALSE
       RETURNING id`,
      [userId]
    );

    res.status(200).json({
      success: true,
      message: "All notifications marked as read.",
      updated_count: result.rowCount,
    });
  } catch (error) {
    console.error("Mark all notifications as read error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update notifications.",
    });
  }
};


// ==========================================
// DELETE ONE NOTIFICATION
// ==========================================

const deleteNotification = async (req, res) => {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    if (!/^\d+$/.test(id) || BigInt(id) <= 0n) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID.",
      });
    }

    const result = await db.query(
      `DELETE FROM notifications
       WHERE id = $1
       AND user_id = $2
       RETURNING id`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Notification not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Notification deleted successfully.",
    });
  } catch (error) {
    console.error("Delete notification error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to delete notification.",
    });
  }
};


// ==========================================
// EXPORT CONTROLLERS
// ==========================================

module.exports = {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
};
