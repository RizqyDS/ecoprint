const { Pool } = require("pg");
require("dotenv").config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
  connectionTimeoutMillis: 10000,
});

pool.on("connect", () => {
  console.log("Connected to Neon PostgreSQL");
});

pool.on("error", (err) => {
  console.error("Unexpected database error:", err.message);
});

// Test koneksi database saat aplikasi dijalankan
const testConnection = async () => {
  try {
    const result = await pool.query("SELECT NOW()");

    console.log("Neon PostgreSQL connection successful!");
    console.log("Database time:", result.rows[0].now);
  } catch (error) {
    console.error("Neon PostgreSQL connection failed:");
    console.error(error.message);
  }
};

testConnection();

module.exports = pool;