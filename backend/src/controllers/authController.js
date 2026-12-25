const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const pool = require("../config/database");
const resend = require("../config/resend");
const cloudinary = require("../config/cloudinary");

// Generic response to avoid revealing whether an email is registered.
const FORGOT_PASSWORD_MESSAGE =
  "If your email is registered, you will receive a password reset link.";

// UPLOAD IMAGE TO CLOUDINARY
const uploadToCloudinary = (buffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "arkaz/customers/avatars",
        resource_type: "image",
        transformation: [
          {
            width: 600,
            height: 600,
            crop: "fill",
            gravity: "face",
          },
        ],
      },
      (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      }
    );

    stream.end(buffer);
  });
};

// REGISTER CUSTOMER
const registerCustomer = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (
      !name ||
      !email ||
      !password ||
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and password are required.",
      });
    }

    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (normalizedName.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Name must contain at least 2 characters.",
      });
    }

    if (normalizedName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Name must not exceed 100 characters.",
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long.",
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured.");
    }

    const existingUser = await pool.query(
      `SELECT id FROM users WHERE LOWER(TRIM(email)) = $1`,
      [normalizedEmail]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users
        (name, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, 'customer', TRUE)
       RETURNING id, name, email, role, avatar_url`,
      [normalizedName, normalizedEmail, passwordHash]
    );

    const user = result.rows[0];

    const token = jwt.sign(
      {
        id: user.id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "1d",
      }
    );

    return res.status(201).json({
      success: true,
      message: "Customer account created successfully.",
      token,
      user,
    });
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Email is already registered.",
      });
    }

    console.error("Customer registration error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create account. Please try again.",
    });
  }
};

// LOGIN
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required.",
      });
    }

    const result = await pool.query(
      `SELECT id, name, email, password_hash, role, is_active,
              avatar_url
       FROM users
       WHERE email = $1`,
      [email.toLowerCase().trim()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    const user = result.rows[0];

    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        message: "This account is inactive.",
      });
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password_hash
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password.",
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is not configured.");
    }

    const token = jwt.sign(
      {
        id: user.id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "1d",
      }
    );

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar_url: user.avatar_url,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// GET CURRENT USER
const getMe = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, email, role, avatar_url
       FROM users
       WHERE id = $1 AND is_active = TRUE`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    return res.status(200).json({
      success: true,
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Get user error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error.",
    });
  }
};

// UPLOAD CUSTOMER AVATAR
const uploadAvatar = async (req, res) => {
  let uploadedPublicId = null;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select an image.",
      });
    }

    // Get existing avatar before replacing it.
    const oldResult = await pool.query(
      `SELECT avatar_public_id
       FROM users
       WHERE id = $1
         AND role = 'customer'
         AND is_active = TRUE`,
      [req.user.id]
    );

    if (oldResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Customer account not found.",
      });
    }

    const oldPublicId = oldResult.rows[0].avatar_public_id;

    // Upload new avatar.
    const uploadResult = await uploadToCloudinary(req.file.buffer);

    uploadedPublicId = uploadResult.public_id;

    // Save new avatar URL and public ID.
    const result = await pool.query(
      `UPDATE users
       SET avatar_url = $1,
           avatar_public_id = $2,
           updated_at = NOW()
       WHERE id = $3
       RETURNING id, name, email, role, avatar_url`,
      [
        uploadResult.secure_url,
        uploadResult.public_id,
        req.user.id,
      ]
    );

    // Database update succeeded. Do not delete the new image in catch.
    uploadedPublicId = null;

    // Delete previous avatar from Cloudinary.
    if (oldPublicId) {
      try {
        await cloudinary.uploader.destroy(oldPublicId);
      } catch (cleanupError) {
        console.error("Old avatar cleanup error:", cleanupError);
      }
    }

    return res.status(200).json({
      success: true,
      message: "Profile photo updated successfully.",
      user: result.rows[0],
    });
  } catch (error) {
    // Clean up newly uploaded image if database update failed.
    if (uploadedPublicId) {
      try {
        await cloudinary.uploader.destroy(uploadedPublicId);
      } catch (cleanupError) {
        console.error("Avatar cleanup error:", cleanupError);
      }
    }

    console.error("Upload avatar error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to upload profile photo.",
    });
  }
};

// REMOVE CUSTOMER AVATAR
const removeAvatar = async (req, res) => {
  try {
    const oldResult = await pool.query(
      `SELECT avatar_public_id
       FROM users
       WHERE id = $1
         AND role = 'customer'
         AND is_active = TRUE`,
      [req.user.id]
    );

    if (oldResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Customer account not found.",
      });
    }

    const oldPublicId = oldResult.rows[0].avatar_public_id;

    // Clear avatar from database.
    const result = await pool.query(
      `UPDATE users
       SET avatar_url = NULL,
           avatar_public_id = NULL,
           updated_at = NOW()
       WHERE id = $1
       RETURNING id, name, email, role, avatar_url`,
      [req.user.id]
    );

    // Delete image from Cloudinary.
    if (oldPublicId) {
      try {
        await cloudinary.uploader.destroy(oldPublicId);
      } catch (cleanupError) {
        console.error("Avatar deletion error:", cleanupError);
      }
    }

    return res.status(200).json({
      success: true,
      message: "Profile photo removed successfully.",
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Remove avatar error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to remove profile photo.",
    });
  }
};

 // UPDATE CUSTOMER PROFILE
const updateProfile = async (req, res) => {
  try {
    const { name } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Name is required.",
      });
    }

    const normalizedName = name.trim();

    if (normalizedName.length < 2) {
      return res.status(400).json({
        success: false,
        message: "Name must contain at least 2 characters.",
      });
    }

    if (normalizedName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Name must not exceed 100 characters.",
      });
    }

    const result = await pool.query(
      `UPDATE users
       SET name = $1,
           updated_at = NOW()
       WHERE id = $2
         AND role = 'customer'
         AND is_active = TRUE
       RETURNING id, name, email, role, avatar_url`,
      [normalizedName, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Customer account not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Update profile error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update profile. Please try again.",
    });
  }
};


// CHANGE CUSTOMER PASSWORD
const changePassword = async (req, res) => {
  try {
    const {
      currentPassword,
      newPassword,
      confirmPassword,
    } = req.body;

    // Validate required fields
    if (
      typeof currentPassword !== "string" ||
      typeof newPassword !== "string" ||
      typeof confirmPassword !== "string" ||
      !currentPassword ||
      !newPassword ||
      !confirmPassword
    ) {
      return res.status(400).json({
        success: false,
        message: "All password fields are required.",
      });
    }

    // Validate new password length
    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 8 characters long.",
      });
    }

    // Validate password confirmation
    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: "New password and confirmation do not match.",
      });
    }

    // Get current password hash
    const result = await pool.query(
      `SELECT password_hash
       FROM users
       WHERE id = $1
         AND role = 'customer'
         AND is_active = TRUE`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Customer account not found.",
      });
    }

    const user = result.rows[0];

    // Verify current password
    const isPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password_hash
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect.",
      });
    }

    // Prevent using the same password
    const isSamePassword = await bcrypt.compare(
      newPassword,
      user.password_hash
    );

    if (isSamePassword) {
      return res.status(400).json({
        success: false,
        message: "New password must be different from current password.",
      });
    }

    // Hash new password
    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    // Update password
    await pool.query(
      `UPDATE users
       SET password_hash = $1,
           updated_at = NOW()
       WHERE id = $2
         AND role = 'customer'
         AND is_active = TRUE`,
      [newPasswordHash, req.user.id]
    );

    // Invalidate unused password reset tokens
    await pool.query(
      `DELETE FROM password_reset_tokens
       WHERE user_id = $1
         AND used_at IS NULL`,
      [req.user.id]
    );

    return res.status(200).json({
      success: true,
      message: "Password changed successfully.",
    });
  } catch (error) {
    console.error("Change password error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to change password. Please try again.",
    });
  }
};


// FORGOT PASSWORD
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || typeof email !== "string") {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address.",
      });
    }

    if (!process.env.FRONTEND_URL || !process.env.RESEND_FROM_EMAIL) {
      throw new Error("Password reset email configuration is incomplete.");
    }

    const normalizedEmail = email.toLowerCase().trim();

    const result = await pool.query(
      `SELECT id, name, email
       FROM users
       WHERE email = $1 AND is_active = TRUE`,
      [normalizedEmail]
    );

    // Return the same response whether the account exists or not.
    if (result.rows.length === 0) {
      return res.status(200).json({
        success: true,
        message: FORGOT_PASSWORD_MESSAGE,
      });
    }

    const user = result.rows[0];

    // Generate a secure random token.
    const resetToken = crypto.randomBytes(32).toString("hex");

    // Store only the SHA-256 hash in the database.
    const tokenHash = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    // Invalidate previous unused reset tokens for this user.
    await pool.query(
      `DELETE FROM password_reset_tokens
       WHERE user_id = $1 AND used_at IS NULL`,
      [user.id]
    );

    // Token expires in 15 minutes.
    await pool.query(
      `INSERT INTO password_reset_tokens
       (user_id, token_hash, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '15 minutes')`,
      [user.id, tokenHash]
    );

    const frontendUrl = process.env.FRONTEND_URL.replace(/\/+$/, "");

    const resetLink = `${frontendUrl}/reset-password?token=${resetToken}`;

    const { data, error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL,
      to: user.email,
      subject: "Reset Your Arkaz Password",
      html: `
        <div style="
          font-family: Arial, sans-serif;
          max-width: 560px;
          margin: 0 auto;
          padding: 32px 24px;
          color: #284333;
          background-color: #fffefa;
        ">
          <h1 style="font-size: 26px;">Arkaz Studio</h1>

          <h2 style="font-size: 20px;">
            Password Reset Request
          </h2>

          <p>Hello ${user.name},</p>

          <p>
            We received a request to reset your Arkaz account password.
            Click the button below to create a new password.
          </p>

          <a
            href="${resetLink}"
            style="
              display: inline-block;
              margin: 20px 0;
              padding: 14px 24px;
              background-color: #284d3b;
              color: #ffffff;
              text-decoration: none;
              border-radius: 6px;
            "
          >
            Reset My Password
          </a>

          <p>
            This link expires in <strong>15 minutes</strong>
            and can only be used once.
          </p>

          <p>
            If you did not request a password reset,
            you can safely ignore this email.
          </p>

          <p style="margin-top: 32px; color: #858779;">
            Best regards,<br />
            Arkaz Studio
          </p>
        </div>
      `,
    });

    if (error) {
      console.error("Resend error:", error);

      // Remove the token if email delivery fails.
      await pool.query(
        `DELETE FROM password_reset_tokens
         WHERE token_hash = $1`,
        [tokenHash]
      );

      return res.status(200).json({
        success: true,
        message: FORGOT_PASSWORD_MESSAGE,
      });
    }

    console.log("Password reset email sent:", data.id);

    return res.status(200).json({
      success: true,
      message: FORGOT_PASSWORD_MESSAGE,
    });
  } catch (error) {
    console.error("Forgot password error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process your request. Please try again.",
    });
  }
};

// RESET PASSWORD
const resetPassword = async (req, res) => {
  const { token, password } = req.body;

  if (
    !token ||
    typeof token !== "string" ||
    !password ||
    typeof password !== "string"
  ) {
    return res.status(400).json({
      success: false,
      message: "Token and new password are required.",
    });
  }

  if (password.length < 8) {
    return res.status(400).json({
      success: false,
      message: "Password must be at least 8 characters long.",
    });
  }

  const client = await pool.connect();

  try {
    const tokenHash = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    await client.query("BEGIN");

    const result = await client.query(
      `SELECT id, user_id
       FROM password_reset_tokens
       WHERE token_hash = $1
         AND expires_at > NOW()
         AND used_at IS NULL
       FOR UPDATE`,
      [tokenHash]
    );

    if (result.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Invalid or expired reset link.",
      });
    }

    const resetRecord = result.rows[0];

    const passwordHash = await bcrypt.hash(password, 10);

    const updateResult = await client.query(
      `UPDATE users
       SET password_hash = $1,
           updated_at = NOW()
       WHERE id = $2 AND is_active = TRUE`,
      [passwordHash, resetRecord.user_id]
    );

    if (updateResult.rowCount === 0) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Unable to reset password for this account.",
      });
    }

    // Mark this token as used.
    await client.query(
      `UPDATE password_reset_tokens
       SET used_at = NOW()
       WHERE id = $1`,
      [resetRecord.id]
    );

    // Invalidate other unused reset tokens for this account.
    await client.query(
      `DELETE FROM password_reset_tokens
       WHERE user_id = $1 AND used_at IS NULL`,
      [resetRecord.user_id]
    );

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      message: "Password has been reset successfully.",
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Reset password error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to reset password. Please try again.",
    });
  } finally {
    client.release();
  }
};

module.exports = {
  registerCustomer,
  login,
  getMe,
  forgotPassword,
  resetPassword,
  uploadAvatar,
  removeAvatar,
  updateProfile,
  changePassword,
};
