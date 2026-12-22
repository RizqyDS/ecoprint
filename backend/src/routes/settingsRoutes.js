const express = require("express");
const router = express.Router();

const {
  getStoreSettings,
  updateStoreSettings,
  uploadStoreLogo,
  getPublicStoreSettings,
} = require("../controllers/settingsController");

const {
  authenticateToken,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const upload = require("../middleware/uploadMiddleware");

// PUBLIC STORE SETTINGS
router.get("/public", getPublicStoreSettings);

router.get(
  "/",
  authenticateToken,
  authorizeRoles("owner"),
  getStoreSettings
);

router.put(
  "/",
  authenticateToken,
  authorizeRoles("owner"),
  updateStoreSettings
);

router.post(
  "/logo",
  authenticateToken,
  authorizeRoles("owner"),
  upload.single("logo"),
  uploadStoreLogo
);

module.exports = router;
