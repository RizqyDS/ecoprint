import { useCallback, useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/useAuth";

import { RxDashboard } from "react-icons/rx";
import { LuBoxes } from "react-icons/lu";
import { PiShoppingCart } from "react-icons/pi";
import { FaRegUser } from "react-icons/fa";
import { MdOutlineReport, MdOutlineDiscount } from "react-icons/md";

import {
  FiChevronLeft,
  FiChevronRight,
  FiX,
  FiSettings,
  FiHelpCircle,
  FiLogOut,
  FiActivity,
  FiSliders,
  FiBarChart2,
  FiTrendingUp,
  FiStar,
  FiMessageCircle,
} from "react-icons/fi";

const API_BASE = "http://localhost:5001/api";

const navigation = [
  {
    icon: RxDashboard,
    label: "Overview",
    path: "/admin",
  },
  {
    icon: FiBarChart2,
    label: "Inventory Overview",
    path: "/admin/inventory-overview",
  },
  {
    icon: PiShoppingCart,
    label: "Orders & bookings",
    path: "/admin/orders",
  },
  {
    icon: FiMessageCircle,
    label: "Live Chat",
    path: "/admin/chat",
    isChat: true,
  },
  {
    icon: LuBoxes,
    label: "Products",
    path: "/admin/products",
  },
  {
    icon: FiStar,
    label: "Reviews",
    path: "/admin/reviews",
  },
  {
    icon: FiActivity,
    label: "Stock Movements",
    path: "/admin/stock-movements",
  },
  {
    icon: FiSliders,
    label: "Inventory Adjustment",
    path: "/admin/inventory-adjustment",
  },
  {
    icon: FaRegUser,
    label: "Customers",
    path: "/admin/customers",
  },
  {
    icon: FiTrendingUp,
    label: "Customer Analytics",
    path: "/admin/customer-analytics",
  },
  {
    icon: MdOutlineReport,
    label: "Sales & reports",
    path: "/admin/sales",
  },
  {
    icon: MdOutlineDiscount,
    label: "Discounts",
    path: "/admin/discounts",
  },
];

export default function AdminSidebar({
  isCollapsed,
  isMobileOpen,
  onToggle,
  onClose,
}) {
  const navigate = useNavigate();
  const { logout, socket } = useAuth();

  const [unreadChatCount, setUnreadChatCount] = useState(0);

  // ==========================================
  // FETCH UNREAD CHAT COUNT
  // ==========================================

  const fetchUnreadChatCount = useCallback(async () => {
    try {
      const token = localStorage.getItem("arkaz-token");

      if (!token) return;

      const response = await fetch(`${API_BASE}/chat/conversations`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) return;

      const data = await response.json();

      const conversations = data.conversations || [];

      const totalUnread = conversations.reduce((total, conversation) => {
        return total + Number(conversation.unread_count || 0);
      }, 0);

      setUnreadChatCount(totalUnread);
    } catch (error) {
      console.error("Failed to fetch unread chat count:", error);
    }
  }, []);

  // ==========================================
  // INITIAL FETCH + BACKUP SYNC
  // ==========================================

  useEffect(() => {
    const initialTimer = setTimeout(() => {
      fetchUnreadChatCount();
    }, 0);

    const interval = setInterval(() => {
      fetchUnreadChatCount();
    }, 10000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [fetchUnreadChatCount]);

  // ==========================================
  // SOCKET.IO REALTIME UPDATE
  // ==========================================

  useEffect(() => {
    if (!socket) return;

    const handleChatUpdate = () => {
      fetchUnreadChatCount();
    };

    socket.on("conversation:new", handleChatUpdate);
    socket.on("conversation:updated", handleChatUpdate);
    socket.on("conversation:read", handleChatUpdate);
    socket.on("conversation:closed", handleChatUpdate);

    return () => {
      socket.off("conversation:new", handleChatUpdate);
      socket.off("conversation:updated", handleChatUpdate);
      socket.off("conversation:read", handleChatUpdate);
      socket.off("conversation:closed", handleChatUpdate);
    };
  }, [socket, fetchUnreadChatCount]);

  // ==========================================
  // LOGOUT
  // ==========================================

  const handleLogout = () => {
    logout();
    onClose();
    navigate("/login", { replace: true });
  };

  // ==========================================
  // BADGE DISPLAY
  // ==========================================

  const formatUnreadCount = (count) => {
    return count > 99 ? "99+" : count;
  };

  return (
    <>
      {/* MOBILE OVERLAY */}
      {isMobileOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`
          fixed lg:sticky
          top-0 left-0 z-50
          h-screen
          bg-[#284d3b] text-white
          flex flex-col
          p-5
          overflow-y-auto
          shrink-0
          transition-all duration-300 ease-in-out

          ${isCollapsed ? "lg:w-19" : "lg:w-56"}

          w-64
          ${
            isMobileOpen
              ? "translate-x-0"
              : "-translate-x-full lg:translate-x-0"
          }
        `}
      >
        {/* HEADER */}
        <div className="flex items-center justify-between mb-10">
          {!isCollapsed && (
            <h1 className="text-2xl font-primary whitespace-nowrap">
              Arkaz Studio
            </h1>
          )}

          <button
            type="button"
            onClick={onToggle}
            className="hidden lg:flex items-center justify-center
              w-8 h-8 rounded-md text-gray-300
              hover:bg-[#365b47] hover:text-white transition"
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? (
              <FiChevronRight size={20} />
            ) : (
              <FiChevronLeft size={20} />
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="lg:hidden flex items-center justify-center
              w-8 h-8 rounded-md hover:bg-[#365b47] transition"
            aria-label="Close sidebar"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* ADMIN LABEL */}
        {!isCollapsed && (
          <p className="text-xs text-gray-300 mb-6 whitespace-nowrap">
            STUDIO ADMIN
          </p>
        )}

        {/* NAVIGATION */}
        <nav className="space-y-2 text-sm">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/admin"}
                onClick={onClose}
                title={
                  isCollapsed
                    ? item.isChat && unreadChatCount > 0
                      ? `${item.label} - ${unreadChatCount} unread`
                      : item.label
                    : ""
                }
                className={({ isActive }) =>
                  `relative flex items-center ${
                    isCollapsed ? "justify-center" : "gap-3"
                  }
                  px-3 py-3 rounded transition
                  ${
                    isActive
                      ? "bg-[#426653] text-white"
                      : "text-gray-300 hover:bg-[#365b47]"
                  }`
                }
              >
                {/* ICON */}
                <span className="relative shrink-0">
                  <Icon size={19} />

                  {/* COLLAPSED BADGE */}
                  {item.isChat && isCollapsed && unreadChatCount > 0 && (
                    <span
                      className="absolute -top-2 -right-3
                        min-w-4 h-4 px-1
                        flex items-center justify-center
                        rounded-full bg-red-500 text-white
                        text-[9px] font-bold"
                    >
                      {formatUnreadCount(unreadChatCount)}
                    </span>
                  )}
                </span>

                {/* LABEL */}
                {!isCollapsed && (
                  <span className="flex-1 whitespace-nowrap">
                    {item.label}
                  </span>
                )}

                {/* EXPANDED BADGE */}
                {item.isChat && !isCollapsed && unreadChatCount > 0 && (
                  <span
                    className="min-w-5 h-5 px-1.5
                      flex items-center justify-center
                      rounded-full bg-red-500 text-white
                      text-[10px] font-bold"
                  >
                    {formatUnreadCount(unreadChatCount)}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* BOTTOM SECTION */}
        <div className="mt-auto pt-8">
          <div className="border-t border-white/20 pt-5 space-y-2">
            <NavLink
              to="/admin/settings"
              onClick={onClose}
              title={isCollapsed ? "Settings" : ""}
              className={({ isActive }) =>
                `w-full flex items-center ${
                  isCollapsed ? "justify-center" : "gap-3"
                } px-3 py-3 rounded transition ${
                  isActive
                    ? "bg-[#426653] text-white"
                    : "text-gray-300 hover:bg-[#365b47]"
                }`
              }
            >
              <FiSettings size={18} className="shrink-0" />

              {!isCollapsed && <span className="text-sm">Settings</span>}
            </NavLink>

            <button
              type="button"
              title={isCollapsed ? "Help & support" : ""}
              className={`w-full flex items-center ${
                isCollapsed ? "justify-center" : "gap-3"
              } px-3 py-3 text-gray-300 hover:bg-[#365b47] rounded transition`}
            >
              <FiHelpCircle size={18} className="shrink-0" />

              {!isCollapsed && <span className="text-sm">Help & support</span>}
            </button>

            {/* LOGOUT */}
            <button
              type="button"
              onClick={handleLogout}
              title={isCollapsed ? "Logout" : ""}
              className={`w-full flex items-center ${
                isCollapsed ? "justify-center" : "gap-3"
              } px-3 py-3 text-gray-300 hover:bg-red-500/20
              hover:text-white rounded transition`}
            >
              <FiLogOut size={18} className="shrink-0" />

              {!isCollapsed && <span className="text-sm">Logout</span>}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
