import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/useAuth";

import {
  FiEye,
  FiEyeOff,
  FiArrowUpRight,
} from "react-icons/fi";

import StoryHero from "../../assets/story/story-hero.png";

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    if (password.length < 8) {
      setMessage("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      await register(name, email, password);
      navigate("/", { replace: true });
    } catch (error) {
      setMessage(error.message || "Unable to create account.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fffefa]">
      <div className="container mx-auto px-4 lg:px-8 min-h-screen flex items-center py-8 lg:py-12">
        <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 bg-white border border-[#deded3] rounded-2xl overflow-hidden shadow-sm">

          {/* Left Image */}
          <div className="hidden lg:block relative min-h-[720px]">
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

          {/* Register Form */}
          <div className="flex items-center justify-center px-6 py-12 sm:px-10 lg:px-12 xl:px-16">
            <div className="w-full max-w-md">

              {/* Mobile Logo */}
              <div className="lg:hidden text-center mb-10">
                <span className="font-primary text-3xl tracking-[0.2em] text-[#284333]">
                  ARKAZ
                </span>
              </div>

              {/* Heading */}
              <div className="mb-8">
                <p className="text-[11px] tracking-[0.25em] uppercase text-[#858779] mb-5">
                  Join Arkaz
                </p>

                <h1 className="font-primary text-3xl sm:text-4xl text-[#284333] mb-3">
                  Create your account.
                </h1>

                <p className="text-sm text-[#858779] leading-6">
                  Create an account to enjoy a more personal shopping
                  experience with Arkaz.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">

                {/* Name */}
                <div>
                  <label
                    htmlFor="name"
                    className="block text-sm font-medium text-[#284333] mb-2"
                  >
                    Full Name
                  </label>

                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setMessage("");
                    }}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    minLength={2}
                    maxLength={100}
                    required
                    className="w-full px-4 py-3.5 text-sm text-[#284333] bg-[#fffefa] border border-[#deded3] rounded-lg outline-none transition-all placeholder:text-[#aaa99c] focus:border-[#426653] focus:ring-2 focus:ring-[#426653]/10"
                  />
                </div>

                {/* Email */}
                <div>
                  <label
                    htmlFor="email"
                    className="block text-sm font-medium text-[#284333] mb-2"
                  >
                    Email Address
                  </label>

                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setMessage("");
                    }}
                    placeholder="Enter your email address"
                    autoComplete="email"
                    required
                    className="w-full px-4 py-3.5 text-sm text-[#284333] bg-[#fffefa] border border-[#deded3] rounded-lg outline-none transition-all placeholder:text-[#aaa99c] focus:border-[#426653] focus:ring-2 focus:ring-[#426653]/10"
                  />
                </div>

                {/* Password */}
                <div>
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-[#284333] mb-2"
                  >
                    Password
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
                      placeholder="Minimum 8 characters"
                      autoComplete="new-password"
                      minLength={8}
                      required
                      className="w-full px-4 py-3.5 pr-12 text-sm text-[#284333] bg-[#fffefa] border border-[#deded3] rounded-lg outline-none transition-all placeholder:text-[#aaa99c] focus:border-[#426653] focus:ring-2 focus:ring-[#426653]/10"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[#858779] hover:text-[#284333]"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div>
                  <label
                    htmlFor="confirmPassword"
                    className="block text-sm font-medium text-[#284333] mb-2"
                  >
                    Confirm Password
                  </label>

                  <div className="relative">
                    <input
                      id="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        setMessage("");
                      }}
                      placeholder="Re-enter your password"
                      autoComplete="new-password"
                      required
                      className="w-full px-4 py-3.5 pr-12 text-sm text-[#284333] bg-[#fffefa] border border-[#deded3] rounded-lg outline-none transition-all placeholder:text-[#aaa99c] focus:border-[#426653] focus:ring-2 focus:ring-[#426653]/10"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowConfirmPassword(!showConfirmPassword)
                      }
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-[#858779] hover:text-[#284333]"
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
                  <p className="text-xs text-red-600">{message}</p>
                )}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-3 bg-[#284d3b] hover:bg-[#1f3c2d] disabled:opacity-60 disabled:cursor-not-allowed text-white py-4 rounded-lg text-sm font-medium transition-all duration-300"
                >
                  {isSubmitting ? "Creating account..." : "Create Account"}
                  {!isSubmitting && <FiArrowUpRight size={17} />}
                </button>
              </form>

              {/* Login Link */}
              <div className="mt-8 text-center">
                <p className="text-sm text-[#858779]">
                  Already have an account?{" "}
                  <Link
                    to="/customer/login"
                    className="font-medium text-[#426653] hover:text-[#284333]"
                  >
                    Sign in
                  </Link>
                </p>
              </div>

              {/* Footer */}
              <div className="mt-8 pt-6 border-t border-[#deded3]">
                <p className="text-center text-xs text-[#858779]">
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
