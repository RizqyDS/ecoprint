require("dotenv").config();

const express = require("express");
const cors = require("cors");

const db = require("./config/database");
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const productRoutes = require("./routes/productRoutes");
const orderRoutes = require("./routes/orderRoutes");
const stockMovementRoutes = require("./routes/stockMovementRoutes");
const settingsRoutes = require("./routes/settingsRoutes");
const customerRoutes = require("./routes/customerRoutes");
const discountRoutes = require("./routes/discountRoutes");
const wishlistRoutes = require("./routes/wishlistRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const shippingRoutes = require("./routes/shippingRoutes");
const chatRoutes = require("./routes/chatRoutes");

const app = express();

// CORS configuration
const allowedOrigins = [
  "http://localhost:5173",
  process.env.FRONTEND_URL,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without origin (Midtrans webhook, Postman, etc.)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      console.log("Blocked by CORS:", origin);

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

// Middleware
app.use(express.json());

// Welcome
app.get("/", (req, res) => {
  res.json({
    message: "Welcome to Arkaz API",
  });
});

// Test database
app.get("/api/test-db", async (req, res) => {
  try {
    const result = await db.query("SELECT NOW()");

    res.status(200).json({
      success: true,
      message: "Database connected successfully",
      time: result.rows[0].now,
    });
  } catch (error) {
    console.error("Database connection failed:", error);

    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

// Authentication routes
app.use("/api/auth", authRoutes);

// Admin routes
app.use("/api/admin", adminRoutes);
// Product routes
app.use("/api/products", productRoutes);
// Order routes
app.use("/api/orders", orderRoutes);
// Payment routes
app.use("/api/payments", paymentRoutes);
// Stock Movement routes
app.use("/api/stock-movements", stockMovementRoutes);
// Settings routes
app.use("/api/settings", settingsRoutes);
// Customer routes
app.use("/api/customers", customerRoutes);
// Discount
app.use("/api/discounts", discountRoutes);
// Wishlist routes
app.use("/api/wishlist", wishlistRoutes);
// Review routes
app.use("/api/reviews", reviewRoutes);
// Notification routes
app.use("/api/notifications", notificationRoutes);
// Shippping routes
app.use("/api/shipping", shippingRoutes);
// Chat routes
app.use("/api/chat", chatRoutes);

module.exports = app;
