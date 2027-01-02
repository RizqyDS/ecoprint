const express = require("express");
const router = express.Router();

const {
  createConversation,
  getConversations,
  getConversationById,
  getConversationMessages,
  sendMessage,
  markConversationAsRead,
  closeConversation,
} = require("../controllers/chatController");

const {
  authenticateToken,
} = require("../middleware/authMiddleware");

// All chat endpoints require authentication.
router.use(authenticateToken);

// Create conversation
router.post("/conversations", createConversation);

// List conversations
router.get("/conversations", getConversations);

// Conversation detail
router.get("/conversations/:id", getConversationById);

// Conversation messages
router.get(
  "/conversations/:id/messages",
  getConversationMessages
);

// Send message
router.post(
  "/conversations/:id/messages",
  sendMessage
);

// Mark messages as read
router.patch(
  "/conversations/:id/read",
  markConversationAsRead
);

// Close conversation
router.patch(
  "/conversations/:id/close",
  closeConversation
);

module.exports = router;
