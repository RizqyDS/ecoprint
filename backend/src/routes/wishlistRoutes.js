const express = require("express");
const router = express.Router();

const {
  getMyWishlist,
  addToWishlist,
  removeFromWishlist,
  checkWishlistStatus,
} = require("../controllers/wishlistController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

// Semua endpoint hanya untuk customer yang login
router.use(authenticateToken);
router.use(authorizeRoles("customer"));

// Ambil wishlist customer
router.get("/", getMyWishlist);

// Periksa status favorit produk
router.get("/:productId/status", checkWishlistStatus);

// Tambahkan produk ke wishlist
router.post("/", addToWishlist);

// Hapus produk dari wishlist
router.delete("/:productId", removeFromWishlist);

module.exports = router;