const db = require("../config/database");

// ==========================================
// HELPERS
// ==========================================

const isValidId = (id) => {
  if (typeof id !== "string" || !/^[1-9]\d*$/.test(id)) {
    return false;
  }

  try {
    return BigInt(id) > 0n;
  } catch {
    return false;
  }
};

const getConversationAccess = async (conversationId, user) => {
  const result = await db.query(
    `SELECT id, customer_id, product_id, assigned_admin_id, status
     FROM conversations
     WHERE id = $1
       AND (
         customer_id = $2
         OR $3 IN ('owner', 'admin')
       )`,
    [conversationId, user.id, user.role],
  );

  return result.rows[0] || null;
};

// ==========================================
// SOCKET.IO HELPERS
// ==========================================

const getFullMessage = async (conversationId, messageId) => {
  const result = await db.query(
    `SELECT
        m.id,
        m.conversation_id,
        m.sender_id,
        m.message,
        m.read_at,
        m.created_at,
        sender.name AS sender_name,
        sender.role AS sender_role,
        sender.avatar_url AS sender_avatar
     FROM messages m
     JOIN users sender ON sender.id = m.sender_id
     WHERE m.id = $1
       AND m.conversation_id = $2`,
    [messageId, conversationId],
  );

  return result.rows[0] || null;
};

// ==========================================
// CHAT NOTIFICATION HELPERS
// ==========================================

const createChatNotifications = async (
  client,
  { conversationId, customerId, senderId, senderRole, message },
) => {
  const senderResult = await client.query(
    `SELECT name FROM users WHERE id = $1`,
    [senderId],
  );

  const senderName = senderResult.rows[0]?.name || "Arkaz Studio";

  const preview =
    message.length > 120 ? `${message.slice(0, 117)}...` : message;

  const isCustomer = senderRole === "customer";

  const title = isCustomer
    ? "New customer message"
    : "New message from Arkaz Studio";

  const notificationMessage = isCustomer
    ? `${senderName}: ${preview}`
    : `Arkaz Studio: ${preview}`;

  const link = isCustomer
    ? `/admin/chat?conversationId=${conversationId}`
    : `/account/chat?conversationId=${conversationId}`;

  const metadata = JSON.stringify({
    conversation_id: String(conversationId),
    sender_id: String(senderId),
    sender_role: senderRole,
  });

  const result = await client.query(
    `WITH recipients AS (
       SELECT id AS user_id
       FROM users
       WHERE $1 = 'customer'
         AND role IN ('owner', 'admin')

       UNION

       SELECT $2::bigint AS user_id
       WHERE $1 IN ('owner', 'admin')
     )
     INSERT INTO notifications (
       user_id,
       order_id,
       type,
       title,
       message,
       link,
       is_read,
       metadata,
       created_at
     )
     SELECT
       user_id,
       NULL,
       'chat_message',
       $3,
       $4,
       $5,
       FALSE,
       $6::jsonb,
       NOW()
     FROM recipients
     RETURNING
       id,
       user_id,
       order_id,
       type,
       title,
       message,
       link,
       is_read,
       metadata,
       created_at`,
    [senderRole, customerId, title, notificationMessage, link, metadata],
  );

  return result.rows;
};

const emitNewNotifications = (req, notifications) => {
  if (!notifications?.length) return;

  const io = getSocketIO(req);

  if (!io) return;

  notifications.forEach((notification) => {
    io.to(`user:${notification.user_id}`).emit(
      "notification:new",
      notification,
    );
  });
};

// ==========================================
// GET CONVERSATION SUMMARY
// ==========================================

const getConversationSummary = async (conversationId) => {
  const result = await db.query(
    `SELECT
        c.id,
        c.customer_id,
        c.product_id,
        c.assigned_admin_id,
        c.status,
        c.last_message_at,
        c.created_at,
        c.updated_at,

        customer.name AS customer_name,
        customer.email AS customer_email,
        customer.avatar_url AS customer_avatar,

        product.name AS product_name,
        product.slug AS product_slug,
        product.image_url AS product_image,

        admin.name AS assigned_admin_name,

        latest.message AS last_message,
        latest.sender_id AS last_sender_id,

        (
          SELECT COUNT(*)
          FROM messages unread
          WHERE unread.conversation_id = c.id
            AND unread.read_at IS NULL
        ) AS unread_count

     FROM conversations c

     JOIN users customer
       ON customer.id = c.customer_id

     LEFT JOIN products product
       ON product.id = c.product_id

     LEFT JOIN users admin
       ON admin.id = c.assigned_admin_id

     LEFT JOIN LATERAL (
       SELECT message, sender_id
       FROM messages
       WHERE conversation_id = c.id
       ORDER BY created_at DESC, id DESC
       LIMIT 1
     ) latest ON TRUE

     WHERE c.id = $1`,
    [conversationId],
  );

  return result.rows[0] || null;
};

// ==========================================
// GET SOCKET INSTANCE
// ==========================================

const getSocketIO = (req) => {
  const io = req.app.get("io");

  if (!io) {
    console.error("Socket.IO instance not found in Express app.");
    return null;
  }

  return io;
};

// ==========================================
// BROADCAST CONVERSATION UPDATE
// ==========================================

const emitConversationUpdated = (io, payload) => {
  io.to("role:owner").emit("conversation:updated", payload);
  io.to("role:admin").emit("conversation:updated", payload);
};

// ==========================================
// BROADCAST NEW MESSAGE
// ==========================================

const emitNewMessage = async (req, conversationId, messageId) => {
  try {
    const io = getSocketIO(req);

    if (!io) return;

    const chatMessage = await getFullMessage(conversationId, messageId);

    if (!chatMessage) return;

    io.to(`conversation:${conversationId}`).emit("message:new", chatMessage);

    emitConversationUpdated(io, {
      conversation_id: String(conversationId),
      message: chatMessage,
    });
  } catch (error) {
    console.error("Socket.IO message event error:", error);
  }
};

// ==========================================
// BROADCAST NEW CONVERSATION
// ==========================================

const emitNewConversation = async (req, conversationId, messageId) => {
  try {
    const io = getSocketIO(req);

    if (!io) return;

    const conversation = await getConversationSummary(conversationId);

    const firstMessage = await getFullMessage(conversationId, messageId);

    if (!conversation || !firstMessage) return;

    const payload = {
      conversation,
      first_message: firstMessage,
    };

    io.to("role:owner").emit("conversation:new", payload);
    io.to("role:admin").emit("conversation:new", payload);

    io.to(`user:${conversation.customer_id}`).emit("conversation:new", payload);

    io.to(`conversation:${conversationId}`).emit("message:new", firstMessage);
  } catch (error) {
    console.error("Socket.IO new conversation error:", error);
  }
};

// ==========================================
// CREATE CONVERSATION
// POST /api/chat/conversations
// ==========================================

const createConversation = async (req, res) => {
  const { product_id, message } = req.body;

  if (req.user.role !== "customer") {
    return res.status(403).json({
      success: false,
      message: "Only customers can start a conversation.",
    });
  }

  if (
    typeof message !== "string" ||
    !message.trim() ||
    message.trim().length > 5000
  ) {
    return res.status(400).json({
      success: false,
      message: "A message is required (maximum 5000 characters).",
    });
  }

  if (
    product_id !== undefined &&
    product_id !== null &&
    !isValidId(String(product_id))
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid product ID.",
    });
  }

  const client = await db.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    if (product_id !== undefined && product_id !== null) {
      const productResult = await client.query(
        `SELECT id
         FROM products
         WHERE id = $1
           AND is_active = TRUE`,
        [product_id],
      );

      if (productResult.rows.length === 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(404).json({
          success: false,
          message: "Product not found or unavailable.",
        });
      }
    }

    const conversationResult = await client.query(
      `INSERT INTO conversations (customer_id, product_id)
       VALUES ($1, $2)
       RETURNING *`,
      [req.user.id, product_id || null],
    );

    const conversation = conversationResult.rows[0];

    const messageResult = await client.query(
      `INSERT INTO messages
         (conversation_id, sender_id, message)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [conversation.id, req.user.id, message.trim()],
    );

    await client.query(
      `UPDATE conversations
       SET last_message_at = NOW(),
           updated_at = NOW()
       WHERE id = $1`,
      [conversation.id],
    );

    const notifications = await createChatNotifications(client, {
      conversationId: String(conversation.id),
      customerId: conversation.customer_id,
      senderId: req.user.id,
      senderRole: req.user.role,
      message: message.trim(),
    });

    await client.query("COMMIT");
    transactionStarted = false;

    emitNewNotifications(req, notifications);

    await emitNewConversation(
      req,
      String(conversation.id),
      messageResult.rows[0].id,
    );

    return res.status(201).json({
      success: true,
      message: "Conversation created successfully.",
      conversation,
      first_message: messageResult.rows[0],
    });
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
    }

    console.error("Create conversation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create conversation.",
    });
  } finally {
    client.release();
  }
};

// ==========================================
// GET CONVERSATIONS
// GET /api/chat/conversations
// ==========================================

const getConversations = async (req, res) => {
  try {
    const { role, id } = req.user;

    const result = await db.query(
      `SELECT
          c.id,
          c.customer_id,
          c.product_id,
          c.assigned_admin_id,
          c.status,
          c.last_message_at,
          c.created_at,
          c.updated_at,

          customer.name AS customer_name,
          customer.email AS customer_email,
          customer.avatar_url AS customer_avatar,

          product.name AS product_name,
          product.slug AS product_slug,
          product.image_url AS product_image,

          admin.name AS assigned_admin_name,

          latest.message AS last_message,
          latest.sender_id AS last_sender_id,

          (
            SELECT COUNT(*)
            FROM messages unread
            WHERE unread.conversation_id = c.id
              AND unread.sender_id <> $1
              AND unread.read_at IS NULL
              AND (
                (
                  $2 IN ('owner', 'admin')
                  AND EXISTS (
                    SELECT 1
                    FROM users unread_sender
                    WHERE unread_sender.id = unread.sender_id
                      AND unread_sender.role = 'customer'
                  )
                )
                OR
                (
                  $2 = 'customer'
                  AND EXISTS (
                    SELECT 1
                    FROM users unread_sender
                    WHERE unread_sender.id = unread.sender_id
                      AND unread_sender.role IN ('owner', 'admin')
                  )
                )
              )
          ) AS unread_count

       FROM conversations c

       JOIN users customer
         ON customer.id = c.customer_id

       LEFT JOIN products product
         ON product.id = c.product_id

       LEFT JOIN users admin
         ON admin.id = c.assigned_admin_id

       LEFT JOIN LATERAL (
         SELECT message, sender_id
         FROM messages
         WHERE conversation_id = c.id
         ORDER BY created_at DESC, id DESC
         LIMIT 1
       ) latest ON TRUE

       WHERE (
         $2 IN ('owner', 'admin')
         OR c.customer_id = $1
       )

       ORDER BY c.last_message_at DESC NULLS LAST, c.id DESC`,
      [id, role],
    );

    return res.status(200).json({
      success: true,
      total: result.rows.length,
      conversations: result.rows,
    });
  } catch (error) {
    console.error("Get conversations error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve conversations.",
    });
  }
};

// ==========================================
// GET CONVERSATION DETAIL
// GET /api/chat/conversations/:id
// ==========================================

const getConversationById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
    }

    const result = await db.query(
      `SELECT
          c.*,
          customer.name AS customer_name,
          customer.email AS customer_email,
          customer.avatar_url AS customer_avatar,
          product.name AS product_name,
          product.slug AS product_slug,
          product.image_url AS product_image,
          admin.name AS assigned_admin_name
       FROM conversations c
       JOIN users customer ON customer.id = c.customer_id
       LEFT JOIN products product ON product.id = c.product_id
       LEFT JOIN users admin ON admin.id = c.assigned_admin_id
       WHERE c.id = $1
         AND (
           c.customer_id = $2
           OR $3 IN ('owner', 'admin')
         )`,
      [id, req.user.id, req.user.role],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    return res.status(200).json({
      success: true,
      conversation: result.rows[0],
    });
  } catch (error) {
    console.error("Get conversation detail error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve conversation.",
    });
  }
};

// ==========================================
// GET CONVERSATION MESSAGES
// GET /api/chat/conversations/:id/messages
// ==========================================

const getConversationMessages = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
    }

    const conversation = await getConversationAccess(id, req.user);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    const result = await db.query(
      `SELECT
          m.id,
          m.conversation_id,
          m.sender_id,
          m.message,
          m.read_at,
          m.created_at,
          sender.name AS sender_name,
          sender.role AS sender_role,
          sender.avatar_url AS sender_avatar
       FROM messages m
       JOIN users sender ON sender.id = m.sender_id
       WHERE m.conversation_id = $1
       ORDER BY m.created_at ASC, m.id ASC`,
      [id],
    );

    return res.status(200).json({
      success: true,
      total: result.rows.length,
      messages: result.rows,
    });
  } catch (error) {
    console.error("Get conversation messages error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve messages.",
    });
  }
};

// ==========================================
// SEND MESSAGE
// POST /api/chat/conversations/:id/messages
// ==========================================

const sendMessage = async (req, res) => {
  const { id } = req.params;
  const { message } = req.body;

  if (!isValidId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid conversation ID.",
    });
  }

  if (
    typeof message !== "string" ||
    !message.trim() ||
    message.trim().length > 5000
  ) {
    return res.status(400).json({
      success: false,
      message: "Message is required (maximum 5000 characters).",
    });
  }

  const client = await db.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    const conversationResult = await client.query(
      `SELECT id, customer_id, status
       FROM conversations
       WHERE id = $1
         AND (
           customer_id = $2
           OR $3 IN ('owner', 'admin')
         )
       FOR UPDATE`,
      [id, req.user.id, req.user.role],
    );

    if (conversationResult.rows.length === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    const conversation = conversationResult.rows[0];

    if (conversation.status === "closed") {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "This conversation is closed.",
      });
    }

    const messageResult = await client.query(
      `INSERT INTO messages
         (conversation_id, sender_id, message)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [id, req.user.id, message.trim()],
    );

    await client.query(
      `UPDATE conversations
       SET last_message_at = NOW(),
           updated_at = NOW()
       WHERE id = $1`,
      [id],
    );

    const notifications = await createChatNotifications(client, {
      conversationId: String(id),
      customerId: conversation.customer_id,
      senderId: req.user.id,
      senderRole: req.user.role,
      message: message.trim(),
    });

    await client.query("COMMIT");
    transactionStarted = false;

    emitNewNotifications(req, notifications);

    await emitNewMessage(req, String(id), messageResult.rows[0].id);

    return res.status(201).json({
      success: true,
      message: "Message sent successfully.",
      chat_message: messageResult.rows[0],
    });
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
    }

    console.error("Send message error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to send message.",
    });
  } finally {
    client.release();
  }
};

// ==========================================
// MARK CONVERSATION AS READ
// PATCH /api/chat/conversations/:id/read
// ==========================================

const markConversationAsRead = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
    }

    const conversation = await getConversationAccess(id, req.user);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    const result = await db.query(
      `UPDATE messages
       SET read_at = NOW()
       WHERE conversation_id = $1
         AND sender_id <> $2
         AND read_at IS NULL
         AND EXISTS (
           SELECT 1
           FROM users sender
           WHERE sender.id = messages.sender_id
             AND (
               (
                 $3 IN ('owner', 'admin')
                 AND sender.role = 'customer'
               )
               OR
               (
                 $3 = 'customer'
                 AND sender.role IN ('owner', 'admin')
               )
             )
         )`,
      [id, req.user.id, req.user.role],
    );

    const io = getSocketIO(req);

    if (io) {
      const payload = {
        conversation_id: String(id),
        reader_id: String(req.user.id),
      };

      io.to("role:owner").emit("conversation:read", payload);
      io.to("role:admin").emit("conversation:read", payload);

      io.to(`user:${conversation.customer_id}`).emit(
        "conversation:read",
        payload,
      );
    }

    return res.status(200).json({
      success: true,
      message: "Conversation marked as read.",
      updated_count: result.rowCount,
    });
  } catch (error) {
    console.error("Mark conversation as read error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to mark conversation as read.",
    });
  }
};

// ==========================================
// CLOSE CONVERSATION
// PATCH /api/chat/conversations/:id/close
// ==========================================

const closeConversation = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID.",
      });
    }

    const result = await db.query(
      `UPDATE conversations
       SET status = 'closed',
           updated_at = NOW()
       WHERE id = $1
         AND (
           customer_id = $2
           OR $3 IN ('owner', 'admin')
         )
       RETURNING *`,
      [id, req.user.id, req.user.role],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found.",
      });
    }

    const conversation = result.rows[0];
    const io = getSocketIO(req);

    if (io) {
      const payload = {
        conversation_id: String(id),
        status: "closed",
        conversation,
      };

      io.to(`conversation:${id}`).emit("conversation:closed", payload);

      emitConversationUpdated(io, payload);

      io.to(`user:${conversation.customer_id}`).emit(
        "conversation:closed",
        payload,
      );
    }

    return res.status(200).json({
      success: true,
      message: "Conversation closed successfully.",
      conversation,
    });
  } catch (error) {
    console.error("Close conversation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to close conversation.",
    });
  }
};

// ==========================================
// EXPORT
// ==========================================

module.exports = {
  createConversation,
  getConversations,
  getConversationById,
  getConversationMessages,
  sendMessage,
  markConversationAsRead,
  closeConversation,
};
