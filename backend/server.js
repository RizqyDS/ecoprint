require("dotenv").config();

const http = require("http");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");

const app = require("./src/app");
const db = require("./src/config/database");

const PORT = process.env.PORT || 5001;

// ==========================================
// SERVER INSTANCE
// ==========================================

const SERVER_INSTANCE = `${process.pid}-${Date.now()}`;

console.log("SERVER INSTANCE:", SERVER_INSTANCE);

// ==========================================
// HTTP SERVER
// ==========================================

const server = http.createServer(app);

// ==========================================
// SOCKET.IO CONFIGURATION
// ==========================================

const allowedOrigins = [
  "http://localhost:5173",
  process.env.FRONTEND_URL,
].filter(Boolean);

const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by Socket.IO CORS"));
    },
    methods: ["GET", "POST"],
    credentials: true,
  },
});

// Make the SAME Socket.IO instance accessible
// from all Express controllers.
app.set("io", io);

// ==========================================
// SOCKET AUTHENTICATION
// ==========================================

io.use(async (socket, next) => {
  try {
    const token =
      socket.handshake.auth?.token ||
      socket.handshake.headers.authorization?.replace(/^Bearer\s+/i, "");

    if (!token) {
      return next(new Error("Authentication token is required."));
    }

    if (!process.env.JWT_SECRET) {
      return next(new Error("JWT_SECRET is not configured."));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.id || !decoded.role) {
      return next(new Error("Invalid authentication payload."));
    }

    const result = await db.query(
      `SELECT id, role
       FROM users
       WHERE id = $1
         AND role = $2
         AND is_active = TRUE`,
      [decoded.id, decoded.role]
    );

    if (result.rows.length === 0) {
      return next(new Error("Account not found or inactive."));
    }

    socket.user = {
      id: String(result.rows[0].id),
      role: result.rows[0].role,
    };

    next();
  } catch (error) {
    console.error("Socket authentication error:", error.message);

    next(new Error("Invalid or expired authentication token."));
  }
});

// ==========================================
// SOCKET CONNECTION
// ==========================================

io.on("connection", (socket) => {
  console.log(
    `Socket connected: User ${socket.user.id} (${socket.user.role})`
  );

  console.log("SOCKET SERVER INSTANCE:", SERVER_INSTANCE);

  // ========================================
  // JOIN PERSONAL AND ROLE ROOMS
  // ========================================

  socket.join(`user:${socket.user.id}`);
  socket.join(`role:${socket.user.role}`);

  console.log("Socket joined rooms:", {
    user: socket.user.id,
    role: socket.user.role,
    rooms: [...socket.rooms],
  });

  // ========================================
  // JOIN CONVERSATION ROOM
  // ========================================

  socket.on("conversation:join", async (conversationId) => {
    try {
      if (
        typeof conversationId !== "string" &&
        typeof conversationId !== "number"
      ) {
        return socket.emit("chat:error", {
          message: "Invalid conversation ID.",
        });
      }

      const normalizedId = String(conversationId);

      if (!/^[1-9]\d*$/.test(normalizedId)) {
        return socket.emit("chat:error", {
          message: "Invalid conversation ID.",
        });
      }

      const result = await db.query(
        `SELECT id, customer_id
         FROM conversations
         WHERE id = $1`,
        [normalizedId]
      );

      if (result.rows.length === 0) {
        return socket.emit("chat:error", {
          message: "Conversation not found.",
        });
      }

      const conversation = result.rows[0];

      const isCustomer =
        String(conversation.customer_id) === socket.user.id &&
        socket.user.role === "customer";

      const isAdmin = ["owner", "admin"].includes(socket.user.role);

      if (!isCustomer && !isAdmin) {
        return socket.emit("chat:error", {
          message: "You do not have permission to access this conversation.",
        });
      }

      socket.join(`conversation:${normalizedId}`);

      console.log("Conversation room joined:", {
        user: socket.user.id,
        role: socket.user.role,
        conversation_id: normalizedId,
      });

      socket.emit("conversation:joined", {
        conversation_id: normalizedId,
        success: true,
      });
    } catch (error) {
      console.error("Join conversation error:", error);

      socket.emit("chat:error", {
        message: "Unable to join conversation.",
      });
    }
  });

  // ========================================
  // LEAVE CONVERSATION ROOM
  // ========================================

  socket.on("conversation:leave", (conversationId) => {
    if (
      typeof conversationId !== "string" &&
      typeof conversationId !== "number"
    ) {
      return;
    }

    const normalizedId = String(conversationId);

    if (!/^[1-9]\d*$/.test(normalizedId)) {
      return;
    }

    socket.leave(`conversation:${normalizedId}`);

    socket.emit("conversation:left", {
      conversation_id: normalizedId,
    });
  });

  // ========================================
  // DISCONNECT
  // ========================================

  socket.on("disconnect", (reason) => {
    console.log(
      `Socket disconnected: User ${socket.user.id} - ${reason}`
    );
  });
});

// ==========================================
// START SERVER
// ==========================================

server.listen(PORT, () => {
  console.log(`Arkaz backend running on port ${PORT}`);
  console.log("Socket.IO server is ready.");
  console.log("SERVER INSTANCE:", SERVER_INSTANCE);
});
