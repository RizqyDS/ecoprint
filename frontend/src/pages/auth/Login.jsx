import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/useAuth";

import { FiEye, FiEyeOff, FiArrowUpRight } from "react-icons/fi";
import StoryHero from "../../assets/story/story-hero.png";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setIsSubmitting(true);

    try {
      const loggedInUser = await login(email, password);

      if (loggedInUser.role === "owner" || loggedInUser.role === "admin") {
        navigate("/admin", { replace: true });
      } else {
        setMessage("You do not have permission to access this dashboard.");
      }
    } catch (error) {
      setMessage(error.message || "Unable to login. Please try again.");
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
                <div className="flex items-center gap-2">
                  <span className="font-primary text-2xl tracking-[0.2em]">
                    ARKAZ
                  </span>
                  <span className="font-primary text-2xl tracking-[0.2em]">
                    ARKAZ
                  </span>
                </div>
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

          {/* Right: Login Form */}
          <div className="flex items-center justify-center px-6 py-12 sm:px-10 lg:px-12 xl:px-16">
            <div className="w-full max-w-md">
              {/* Mobile Logo */}
              <div className="lg:hidden text-center mb-12">
                <div className="flex items-center justify-center gap-2 text-[#284333]">
                  <span className="font-primary text-3xl tracking-[0.2em]">
                    ARKAZ
                  </span>
                  <span className="font-primary text-3xl tracking-[0.2em]">
                    ARKAZ
                  </span>
                </div>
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
                  Welcome back.
                </h1>

                <p className="text-sm text-[#858779] leading-6">
                  Sign in to manage your Arkaz store and keep everything running
                  smoothly.
                </p>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-6">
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
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="password"
                      className="block text-sm font-medium text-[#284333]"
                    >
                      Password
                    </label>

                    <Link
                      to="/forgot-password"
                      className="text-xs text-[#426653] hover:text-[#284333] transition-colors"
                    >
                      Forgot Password?
                    </Link>
                  </div>

                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setMessage("");
                      }}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      required
                      className="w-full px-4 py-3.5 pr-12 text-sm text-[#284333] bg-[#fffefa] border border-[#deded3] rounded-lg outline-none transition-all placeholder:text-[#aaa99c] focus:border-[#426653] focus:ring-2 focus:ring-[#426653]/10"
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

                {/* Message */}
                {message && <p className="text-xs text-[#426653]">{message}</p>}

                {/* Submit */}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-3 bg-[#284d3b] hover:bg-[#1f3c2d] disabled:opacity-60 disabled:cursor-not-allowed text-white py-4 rounded-lg text-sm font-medium transition-all duration-300"
                >
                  {isSubmitting ? "Signing in..." : "Sign In"}
                  {!isSubmitting && <FiArrowUpRight size={17} />}
                </button>
              </form>

              {/* Footer */}
              <div className="mt-12 pt-6 border-t border-[#deded3]">
                <p className="text-center text-xs text-[#858779] leading-6">
                  Authorized personnel only.
                  <br />© {new Date().getFullYear()} Arkaz. All rights reserved.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
