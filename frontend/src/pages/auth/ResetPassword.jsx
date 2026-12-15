import { useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";

import {
  FiEye,
  FiEyeOff,
  FiArrowLeft,
  FiArrowUpRight,
  FiCheckCircle,
} from "react-icons/fi";

import StoryHero from "../../assets/story/story-hero.png";

const API_URL = "http://localhost:5001/api";

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setIsSuccess(false);

    if (!token) {
      setMessage("Invalid or missing reset password token.");
      return;
    }

    if (password.length < 8) {
      setMessage("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(
        `${API_URL}/auth/reset-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            token,
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to reset password."
        );
      }

      setIsSuccess(true);
      setMessage("Your password has been reset successfully.");

      setPassword("");
      setConfirmPassword("");
    } catch (error) {
      setIsSuccess(false);
      setMessage(
        error.message || "Something went wrong. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fffefa]">
      <div className="container mx-auto px-4 lg:px-8 min-h-screen flex items-center py-8 lg:py-12">
        <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 bg-white border border-[#deded3] rounded-2xl overflow-hidden shadow-sm">

          {/* Left: Image Section */}
          <div className="hidden lg:block relative min-h-[680px]">
            <img
              src={StoryHero}
              alt="Arkaz botanical craftsmanship"
              className="absolute inset-0 w-full h-full object-cover"
            />

            <div className="absolute inset-0 bg-[#172d20]/45" />

            <div className="relative z-10 h-full flex flex-col justify-between p-10 xl:p-14 text-white">
              <div>
                <span className="font-primary text-2xl tracking-[0.2em]">
                  ARKAZ
                </span>
              </div>

              <div className="max-w-md">
                <p className="text-xs tracking-[0.25em] uppercase mb-5 text-white/80">
                  Botanical Prints. Everyday Poetry.
                </p>

                <h2 className="font-primary text-4xl xl:text-5xl leading-tight mb-5">
                  Nature leaves an impression.
                </h2>

                <p className="text-sm leading-7 text-white/80 max-w-sm">
                  Every leaf tells a story. Every creation carries a piece of
                  nature, thoughtfully handcrafted for everyday living.
                </p>
              </div>

              <p className="text-xs tracking-wide text-white/70">
                Handcrafted in Tangerang, Indonesia.
              </p>
            </div>
          </div>

          {/* Right: Reset Password Form */}
          <div className="flex items-center justify-center px-6 py-12 sm:px-10 lg:px-12 xl:px-16">
            <div className="w-full max-w-md">

              {/* Mobile Logo */}
              <div className="lg:hidden text-center mb-12">
                <span className="font-primary text-3xl tracking-[0.2em] text-[#284333]">
                  ARKAZ
                </span>

                <p className="text-[10px] tracking-[0.25em] text-[#858779] mt-2">
                  ADMIN PORTAL
                </p>
              </div>

              {/* Heading */}
              <div className="mb-10">
                <p className="hidden lg:block text-[11px] tracking-[0.25em] uppercase text-[#858779] mb-5">
                  Admin Portal
                </p>

                <h1 className="font-primary text-3xl sm:text-4xl text-[#284333] mb-3">
                  Create new password.
                </h1>

                <p className="text-sm text-[#858779] leading-6">
                  Choose a strong password that you haven't used before.
                </p>
              </div>

              {/* Invalid Token */}
              {!token && !isSuccess && (
                <div className="mb-6 p-4 bg-[#fffefa] border border-[#deded3] rounded-lg">
                  <p className="text-sm text-[#858779] leading-6">
                    This password reset link is invalid or incomplete.
                    Please request a new reset link.
                  </p>

                  <Link
                    to="/forgot-password"
                    className="inline-block mt-3 text-sm text-[#426653] hover:text-[#284333]"
                  >
                    Request a new link
                  </Link>
                </div>
              )}

              {/* Success Message */}
              {isSuccess ? (
                <div className="space-y-6">
                  <div className="p-5 bg-[#f4f7f2] border border-[#dce5da] rounded-lg">
                    <div className="flex items-start gap-3">
                      <FiCheckCircle
                        size={22}
                        className="text-[#426653] mt-0.5 shrink-0"
                      />

                      <div>
                        <h3 className="text-sm font-medium text-[#284333] mb-2">
                          Password updated!
                        </h3>

                        <p className="text-sm text-[#858779] leading-6">
                          {message} You can now sign in using your new password.
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate("/login", { replace: true })}
                    className="w-full flex items-center justify-center gap-3 bg-[#284d3b] hover:bg-[#1f3c2d] text-white py-4 rounded-lg text-sm font-medium transition-all duration-300"
                  >
                    Back to Sign In
                    <FiArrowUpRight size={17} />
                  </button>
                </div>
              ) : (
                <>
                  {/* Form */}
                  <form
                    onSubmit={handleSubmit}
                    className="space-y-6"
                  >
                    {/* New Password */}
                    <div>
                      <label
                        htmlFor="password"
                        className="block text-sm font-medium text-[#284333] mb-2"
                      >
                        New Password
                      </label>

                      <div className="relative">
                        <input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            setMessage("");
                          }}
                          placeholder="Enter your new password"
                          autoComplete="new-password"
                          minLength={8}
                          required
                          disabled={!token || isSubmitting}
                          className="w-full px-4 py-3.5 pr-12 text-sm text-[#284333] bg-[#fffefa] border border-[#deded3] rounded-lg outline-none transition-all placeholder:text-[#aaa99c] focus:border-[#426653] focus:ring-2 focus:ring-[#426653]/10 disabled:opacity-60"
                        />

                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-[#858779] hover:text-[#284333] transition-colors"
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                        >
                          {showPassword ? (
                            <FiEyeOff size={18} />
                          ) : (
                            <FiEye size={18} />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Confirm Password */}
                    <div>
                      <label
                        htmlFor="confirmPassword"
                        className="block text-sm font-medium text-[#284333] mb-2"
                      >
                        Confirm New Password
                      </label>

                      <div className="relative">
                        <input
                          id="confirmPassword"
                          type={
                            showConfirmPassword ? "text" : "password"
                          }
                          value={confirmPassword}
                          onChange={(e) => {
                            setConfirmPassword(e.target.value);
                            setMessage("");
                          }}
                          placeholder="Confirm your new password"
                          autoComplete="new-password"
                          required
                          disabled={!token || isSubmitting}
                          className="w-full px-4 py-3.5 pr-12 text-sm text-[#284333] bg-[#fffefa] border border-[#deded3] rounded-lg outline-none transition-all placeholder:text-[#aaa99c] focus:border-[#426653] focus:ring-2 focus:ring-[#426653]/10 disabled:opacity-60"
                        />

                        <button
                          type="button"
                          onClick={() =>
                            setShowConfirmPassword(!showConfirmPassword)
                          }
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-[#858779] hover:text-[#284333] transition-colors"
                          aria-label={
                            showConfirmPassword
                              ? "Hide password"
                              : "Show password"
                          }
                        >
                          {showConfirmPassword ? (
                            <FiEyeOff size={18} />
                          ) : (
                            <FiEye size={18} />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Message */}
                    {message && (
                      <p className="text-xs text-red-600 leading-6">
                        {message}
                      </p>
                    )}

                    {/* Submit */}
                    <button
                      type="submit"
                      disabled={!token || isSubmitting}
                      className="w-full flex items-center justify-center gap-3 bg-[#284d3b] hover:bg-[#1f3c2d] disabled:opacity-60 disabled:cursor-not-allowed text-white py-4 rounded-lg text-sm font-medium transition-all duration-300"
                    >
                      {isSubmitting ? "Updating Password..." : "Reset Password"}

                      {!isSubmitting && (
                        <FiArrowUpRight size={17} />
                      )}
                    </button>
                  </form>

                  {/* Back to Login */}
                  <div className="mt-8">
                    <Link
                      to="/login"
                      className="flex items-center justify-center gap-2 text-sm text-[#858779] hover:text-[#284333] transition-colors"
                    >
                      <FiArrowLeft size={16} />
                      Back to Sign In
                    </Link>
                  </div>
                </>
              )}

              {/* Footer */}
              <div className="mt-12 pt-6 border-t border-[#deded3]">
                <p className="text-center text-xs text-[#858779] leading-6">
                  Authorized personnel only.
                  <br />
                  © {new Date().getFullYear()} Arkaz. All rights reserved.
                </p>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
}