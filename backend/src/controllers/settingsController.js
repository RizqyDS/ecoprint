
const db = require("../config/database");
const cloudinary = require("../config/cloudinary");

// GET STORE SETTINGS
const getStoreSettings = async (req, res) => {
  try {
    const result = await db.query(
      "SELECT * FROM store_settings WHERE id = 1"
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Store settings not found.",
      });
    }

    res.status(200).json({
      success: true,
      settings: result.rows[0],
    });
  } catch (error) {
    console.error("Get store settings error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve store settings.",
    });
  }
};

// UPDATE STORE SETTINGS
const updateStoreSettings = async (req, res) => {
  try {
    const {
      store_name,
      description,
      email,
      phone,
      whatsapp,
      address,
      city,
      province,
      postal_code,
      instagram,
      website,
    } = req.body;

    if (!store_name || !store_name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Store name is required.",
      });
    }

    const result = await db.query(
      `UPDATE store_settings
       SET
         store_name = $1,
         description = $2,
         email = $3,
         phone = $4,
         whatsapp = $5,
         address = $6,
         city = $7,
         province = $8,
         postal_code = $9,
         instagram = $10,
         website = $11,
         updated_at = CURRENT_TIMESTAMP
       WHERE id = 1
       RETURNING *`,
      [
        store_name.trim(),
        description || null,
        email || null,
        phone || null,
        whatsapp || null,
        address || null,
        city || null,
        province || null,
        postal_code || null,
        instagram || null,
        website || null,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Store settings not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Store settings updated successfully.",
      settings: result.rows[0],
    });
  } catch (error) {
    console.error("Update store settings error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update store settings.",
    });
  }
};

// UPLOAD STORE LOGO
const uploadStoreLogo = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a logo image.",
      });
    }

    const currentResult = await db.query(
      "SELECT logo_public_id FROM store_settings WHERE id = 1"
    );

    if (currentResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Store settings not found.",
      });
    }

    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "arkaz/settings",
          public_id: "store-logo",
          overwrite: true,
          resource_type: "image",
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );

      stream.end(req.file.buffer);
    });

    const result = await db.query(
      `UPDATE store_settings
       SET
         logo_url = $1,
         logo_public_id = $2,
         updated_at = CURRENT_TIMESTAMP
       WHERE id = 1
       RETURNING *`,
      [uploadResult.secure_url, uploadResult.public_id]
    );

    res.status(200).json({
      success: true,
      message: "Store logo uploaded successfully.",
      settings: result.rows[0],
    });
  } catch (error) {
    console.error("Upload store logo error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to upload store logo.",
    });
  }
};

// GET PUBLIC STORE SETTINGS
const getPublicStoreSettings = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT
         store_name,
         logo_url,
         description,
         email,
         phone,
         whatsapp,
         address,
         city,
         province,
         postal_code,
         instagram,
         website
       FROM store_settings
       WHERE id = 1`
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Store settings not found.",
      });
    }

    res.status(200).json({
      success: true,
      settings: result.rows[0],
    });
  } catch (error) {
    console.error("Get public store settings error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to retrieve store settings.",
    });
  }
};

module.exports = {
  getStoreSettings,
  updateStoreSettings,
  uploadStoreLogo,
  getPublicStoreSettings,
};