import { useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";

import {
  FiUser,
  FiMail,
  FiPackage,
  FiLogOut,
  FiArrowRight,
  FiCamera,
  FiTrash2,
  FiX,
  FiEdit2,
  FiCheck,
  FiLock,
  FiStar,
} from "react-icons/fi";

import Navbar from "../../components/client/Navbar";
import Footer from "../../components/client/Footer";
import Topbar from "../../components/client/Topbar";

import { useCart } from "../../context/useCart";
import { useAuth } from "../../context/useAuth";

export default function Account() {
  const {
    user,
    logout,
    uploadAvatar,
    removeAvatar,
    updateProfile,
    changePassword,
  } = useAuth();

  const { clearCart } = useCart();
  const navigate = useNavigate();

  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);

  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState(user?.name || "");
  const [savingProfile, setSavingProfile] = useState(false);

  // Change password states
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Generate initials for default avatar
  const getInitials = (name) => {
    if (!name) return "U";

    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word.charAt(0).toUpperCase())
      .join("");
  };

  // Select avatar image
  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    setMessage("");
    setError("");

    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG, and WEBP images are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must not exceed 5 MB.");
      event.target.value = "";
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  // Cancel selected image
  const handleCancelPreview = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(null);
    setPreviewUrl(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }

    setError("");
    setMessage("");
  };

  // Upload avatar
  const handleUploadAvatar = async () => {
    if (!selectedFile) return;

    try {
      setUploading(true);
      setError("");
      setMessage("");

      await uploadAvatar(selectedFile);

      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }

      setSelectedFile(null);
      setPreviewUrl(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setMessage("Your profile photo has been updated successfully.");
    } catch (err) {
      setError(err.message || "Unable to upload profile photo.");
    } finally {
      setUploading(false);
    }
  };

  // Remove avatar
  const handleRemoveAvatar = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to remove your profile photo?",
    );

    if (!confirmed) return;

    try {
      setRemoving(true);
      setError("");
      setMessage("");

      handleCancelPreview();

      await removeAvatar();

      setMessage("Your profile photo has been removed.");
    } catch (err) {
      setError(err.message || "Unable to remove profile photo.");
    } finally {
      setRemoving(false);
    }
  };

  // Start editing profile
  const handleEditProfile = () => {
    setEditedName(user?.name || "");
    setIsEditing(true);
    setMessage("");
    setError("");
  };

  // Cancel editing profile
  const handleCancelEdit = () => {
    setEditedName(user?.name || "");
    setIsEditing(false);
    setMessage("");
    setError("");
  };

  // Save profile changes
  const handleSaveProfile = async (event) => {
    event.preventDefault();

    const trimmedName = editedName.trim();

    if (trimmedName.length < 2) {
      setError("Name must contain at least 2 characters.");
      return;
    }

    if (trimmedName.length > 100) {
      setError("Name must not exceed 100 characters.");
      return;
    }

    try {
      setSavingProfile(true);
      setError("");
      setMessage("");

      await updateProfile(trimmedName);

      setIsEditing(false);
      setMessage("Your profile has been updated successfully.");
    } catch (err) {
      setError(err.message || "Unable to update your profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  // Change customer password
  const handleChangePassword = async (event) => {
    event.preventDefault();

    setMessage("");
    setError("");

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    try {
      setChangingPassword(true);

      await changePassword(currentPassword, newPassword, confirmPassword);

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setShowPasswords(false);

      setMessage("Your password has been changed successfully.");
    } catch (err) {
      setError(err.message || "Unable to change password.");
    } finally {
      setChangingPassword(false);
    }
  };

  // Logout
  const handleLogout = () => {
    clearCart();
    logout();
    navigate("/");
  };

  const currentAvatar = previewUrl || user?.avatar_url;

  return (
    <>
      <Topbar />
      <Navbar />

      <main className="bg-background min-h-[70vh] py-16 md:py-24">
        <div className="container mx-auto px-4 lg:px-8 max-w-5xl">
          {/* PAGE HEADING */}
          <div className="mb-12">
            <p className="text-xs tracking-widest text-secondary mb-4">
              YOUR PERSONAL SPACE
            </p>

            <h1 className="text-4xl md:text-5xl font-primary text-secondary">
              My Account
            </h1>

            <p className="text-sm text-secondary/70 mt-4 leading-7">
              Welcome back, {user?.name || "Customer"}. Manage your account and
              keep track of your orders.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* ACCOUNT INFORMATION */}
            <section className="md:col-span-2 border border-secondary/20 p-6 md:p-8">
              <div className="flex items-center justify-between gap-4 mb-8">
                <div className="flex items-center gap-3">
                  <FiUser size={22} className="text-secondary" />

                  <h2 className="text-2xl font-primary text-secondary">
                    Account Information
                  </h2>
                </div>
              </div>

              {/* PROFILE AVATAR */}
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 pb-8 mb-8 border-b border-secondary/10">
                <div className="relative shrink-0">
                  <div className="w-28 h-28 rounded-full overflow-hidden bg-[#284333] border border-secondary/20 flex items-center justify-center">
                    {currentAvatar ? (
                      <img
                        src={currentAvatar}
                        alt={`${user?.name || "Customer"} profile`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-3xl font-primary text-background">
                        {getInitials(user?.name)}
                      </span>
                    )}
                  </div>

                  <div className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-background border border-secondary/20 flex items-center justify-center text-secondary">
                    <FiCamera size={16} />
                  </div>
                </div>

                <div className="text-center sm:text-left flex-1">
                  <h3 className="text-xl font-primary text-secondary">
                    {user?.name || "Customer"}
                  </h3>

                  <p className="text-xs text-secondary/60 mt-2">
                    PROFILE PHOTO
                  </p>

                  <p className="text-xs text-secondary/60 mt-2 leading-5">
                    Upload a JPG, PNG, or WEBP image. Maximum file size is 5 MB.
                  </p>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 mt-5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading || removing}
                      className="flex items-center gap-2 px-5 py-3 bg-secondary text-background text-xs tracking-wider hover:bg-secondary/90 transition disabled:opacity-50"
                    >
                      <FiCamera size={15} />
                      {user?.avatar_url ? "Change Photo" : "Upload Photo"}
                    </button>

                    {user?.avatar_url && (
                      <button
                        type="button"
                        onClick={handleRemoveAvatar}
                        disabled={uploading || removing}
                        className="flex items-center gap-2 px-5 py-3 border border-secondary/20 text-secondary text-xs tracking-wider hover:bg-secondary hover:text-background transition disabled:opacity-50"
                      >
                        <FiTrash2 size={15} />
                        {removing ? "Removing..." : "Remove Photo"}
                      </button>
                    )}
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </div>
              </div>

              {/* IMAGE PREVIEW */}
              {selectedFile && previewUrl && (
                <div className="mb-8 p-5 border border-secondary/20">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-medium text-secondary">
                      Photo Preview
                    </h3>

                    <button
                      type="button"
                      onClick={handleCancelPreview}
                      disabled={uploading}
                      className="text-secondary/60 hover:text-secondary"
                      aria-label="Cancel preview"
                    >
                      <FiX size={19} />
                    </button>
                  </div>

                  <div className="flex items-center gap-5">
                    <img
                      src={previewUrl}
                      alt="Avatar preview"
                      className="w-20 h-20 rounded-full object-cover border border-secondary/20"
                    />

                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-secondary truncate">
                        {selectedFile.name}
                      </p>

                      <p className="text-xs text-secondary/50 mt-1">
                        {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                      </p>

                      <button
                        type="button"
                        onClick={handleUploadAvatar}
                        disabled={uploading}
                        className="mt-3 px-5 py-2 bg-secondary text-background text-xs hover:bg-secondary/90 transition disabled:opacity-50"
                      >
                        {uploading ? "Uploading..." : "Save Photo"}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* SUCCESS MESSAGE */}
              {message && (
                <div className="mb-6 p-4 border border-green-700/20 bg-green-700/5 text-green-800 text-sm">
                  {message}
                </div>
              )}

              {/* ERROR MESSAGE */}
              {error && (
                <div className="mb-6 p-4 border border-red-500/20 bg-red-500/5 text-red-600 text-sm">
                  {error}
                </div>
              )}

              {/* USER INFORMATION */}
              <div className="space-y-6">
                {/* FULL NAME */}
                <div>
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <p className="text-xs text-secondary/60">FULL NAME</p>

                    {!isEditing && (
                      <button
                        type="button"
                        onClick={handleEditProfile}
                        className="flex items-center gap-2 text-xs text-secondary hover:opacity-70 transition"
                      >
                        <FiEdit2 size={14} />
                        Edit Profile
                      </button>
                    )}
                  </div>

                  {isEditing ? (
                    <form onSubmit={handleSaveProfile}>
                      <div className="flex items-center gap-3 border border-secondary/30 px-4 py-3">
                        <FiUser size={17} className="text-secondary shrink-0" />

                        <input
                          type="text"
                          value={editedName}
                          onChange={(event) =>
                            setEditedName(event.target.value)
                          }
                          maxLength={100}
                          autoFocus
                          disabled={savingProfile}
                          placeholder="Enter your full name"
                          className="w-full bg-transparent outline-none text-sm text-secondary"
                        />
                      </div>

                      <div className="flex flex-wrap gap-3 mt-4">
                        <button
                          type="submit"
                          disabled={savingProfile}
                          className="flex items-center gap-2 px-5 py-3 bg-secondary text-background text-xs tracking-wider hover:bg-secondary/90 transition disabled:opacity-50"
                        >
                          <FiCheck size={15} />
                          {savingProfile ? "Saving..." : "Save Changes"}
                        </button>

                        <button
                          type="button"
                          onClick={handleCancelEdit}
                          disabled={savingProfile}
                          className="flex items-center gap-2 px-5 py-3 border border-secondary/20 text-secondary text-xs tracking-wider hover:bg-secondary hover:text-background transition disabled:opacity-50"
                        >
                          <FiX size={15} />
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex items-center gap-3 text-secondary">
                      <FiUser size={17} />
                      <p className="text-sm">{user?.name || "-"}</p>
                    </div>
                  )}
                </div>

                <div className="border-t border-secondary/10" />

                {/* EMAIL */}
                <div>
                  <p className="text-xs text-secondary/60 mb-2">
                    EMAIL ADDRESS
                  </p>

                  <div className="flex items-center gap-3 text-secondary">
                    <FiMail size={17} />
                    <p className="text-sm break-all">{user?.email || "-"}</p>
                  </div>

                  <p className="text-xs text-secondary/40 mt-2">
                    Email address cannot be changed.
                  </p>
                </div>

                <div className="border-t border-secondary/10" />

                {/* ACCOUNT TYPE */}
                <div>
                  <p className="text-xs text-secondary/60 mb-2">ACCOUNT TYPE</p>

                  <p className="text-sm text-secondary capitalize">Customer</p>
                </div>

                <div className="border-t border-secondary/10" />

                {/* CHANGE PASSWORD */}
                <div>
                  <div className="flex items-center gap-3 mb-5">
                    <FiLock size={19} className="text-secondary" />

                    <h3 className="text-lg font-primary text-secondary">
                      Change Password
                    </h3>
                  </div>

                  <form onSubmit={handleChangePassword} className="space-y-5">
                    <div>
                      <label className="block text-xs text-secondary/60 mb-2">
                        CURRENT PASSWORD
                      </label>

                      <input
                        type={showPasswords ? "text" : "password"}
                        value={currentPassword}
                        onChange={(event) =>
                          setCurrentPassword(event.target.value)
                        }
                        required
                        autoComplete="current-password"
                        disabled={changingPassword}
                        placeholder="Enter current password"
                        className="w-full border border-secondary/30 px-4 py-3 bg-transparent outline-none text-sm text-secondary focus:border-secondary"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-secondary/60 mb-2">
                        NEW PASSWORD
                      </label>

                      <input
                        type={showPasswords ? "text" : "password"}
                        value={newPassword}
                        onChange={(event) => setNewPassword(event.target.value)}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        disabled={changingPassword}
                        placeholder="Enter new password"
                        className="w-full border border-secondary/30 px-4 py-3 bg-transparent outline-none text-sm text-secondary focus:border-secondary"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-secondary/60 mb-2">
                        CONFIRM NEW PASSWORD
                      </label>

                      <input
                        type={showPasswords ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(event) =>
                          setConfirmPassword(event.target.value)
                        }
                        required
                        minLength={8}
                        autoComplete="new-password"
                        disabled={changingPassword}
                        placeholder="Confirm new password"
                        className="w-full border border-secondary/30 px-4 py-3 bg-transparent outline-none text-sm text-secondary focus:border-secondary"
                      />
                    </div>

                    <label className="flex items-center gap-2 text-xs text-secondary/70 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showPasswords}
                        onChange={(event) =>
                          setShowPasswords(event.target.checked)
                        }
                        className="accent-[#284333]"
                      />
                      Show passwords
                    </label>

                    <p className="text-xs text-secondary/50">
                      Your new password must contain at least 8 characters.
                    </p>

                    <button
                      type="submit"
                      disabled={
                        changingPassword ||
                        !currentPassword ||
                        !newPassword ||
                        !confirmPassword
                      }
                      className="flex items-center gap-2 px-6 py-3 bg-secondary text-background text-xs tracking-wider hover:bg-secondary/90 transition disabled:opacity-50"
                    >
                      <FiLock size={15} />

                      {changingPassword
                        ? "Changing Password..."
                        : "Update Password"}
                    </button>
                  </form>
                </div>
              </div>
            </section>

            {/* ACCOUNT MENU */}
            <aside className="flex flex-col gap-4">
              <Link
                to="/account/orders"
                className="group border border-secondary/20 p-6 hover:bg-secondary hover:text-background transition"
              >
                <div className="flex items-center justify-between mb-5">
                  <FiPackage size={23} />

                  <FiArrowRight
                    size={18}
                    className="group-hover:translate-x-1 transition"
                  />
                </div>

                <h3 className="text-xl font-primary">My Orders</h3>

                <p className="text-xs mt-2 opacity-70 leading-5">
                  View your order history and order status.
                </p>
              </Link>

              <Link
                to="/account/reviews"
                className="group border border-secondary/20 p-6 hover:bg-secondary hover:text-background transition"
              >
                <div className="flex items-center justify-between mb-5">
                  <FiStar size={23} />

                  <FiArrowRight
                    size={18}
                    className="group-hover:translate-x-1 transition"
                  />
                </div>

                <h3 className="text-xl font-primary">My Reviews</h3>

                <p className="text-xs mt-2 opacity-70 leading-5">
                  View, edit, and manage your product reviews.
                </p>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center justify-between border border-secondary/20 p-6 text-secondary hover:bg-secondary hover:text-background transition text-left"
              >
                <div>
                  <h3 className="text-xl font-primary">Sign Out</h3>

                  <p className="text-xs mt-2 opacity-70">
                    Log out from your account.
                  </p>
                </div>

                <FiLogOut size={20} />
              </button>
            </aside>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
