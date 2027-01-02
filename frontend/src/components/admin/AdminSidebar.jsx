import { useCallback, useEffect, useState } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../context/useAuth";

import { RxDashboard } from "react-icons/rx";
import { LuBoxes } from "react-icons/lu";
import { PiShoppingCart } from "react-icons/pi";
import { FaRegUser } from "react-icons/fa";
import { MdOutlineReport, MdOutlineDiscount } from "react-icons/md";

import {
  FiChevronLeft,
  FiChevronRight,
  FiChevronDown,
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
  FiPackage,
  FiShoppingBag,
  FiUsers,
} from "react-icons/fi";

const API_BASE = "http://localhost:5001/api";

// ==========================================
// NAVIGATION GROUPS
// ==========================================

const navigationGroups = [
  {
    label: "Store Management",
    icon: FiPackage,
    items: [
      {
        icon: FiBarChart2,
        label: "Inventory Overview",
        path: "/admin/inventory-overview",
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
    ],
  },
  {
    label: "Sales & Orders",
    icon: FiShoppingBag,
    items: [
      {
        icon: PiShoppingCart,
        label: "Orders & bookings",
        path: "/admin/orders",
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
    ],
  },
  {
    label: "Customer Relations",
    icon: FiUsers,
    items: [
      {
        icon: FiMessageCircle,
        label: "Live Chat",
        path: "/admin/chat",
        isChat: true,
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
    ],
  },
];

export default function AdminSidebar({
  isCollapsed,
  isMobileOpen,
  onToggle,
  onClose,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout, socket } = useAuth();

  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const [openGroups, setOpenGroups] = useState({});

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
  // TOGGLE GROUP
  // ==========================================

  const toggleGroup = (groupLabel) => {
    setOpenGroups((current) => ({
      ...current,
      [groupLabel]: !current[groupLabel],
    }));
  };

  // ==========================================
  // CHECK ACTIVE GROUP
  // ==========================================

  const isGroupActive = (group) => {
    return group.items.some(
      (item) =>
        location.pathname === item.path ||
        location.pathname.startsWith(`${item.path}/`),
    );
  };

  const isGroupOpen = (group) => {
    if (Object.prototype.hasOwnProperty.call(openGroups, group.label)) {
      return openGroups[group.label];
    }

    return isGroupActive(group);
  };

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

  // ==========================================
  // RENDER NAVIGATION ITEM
  // ==========================================

  const renderNavigationItem = (item) => {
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
          px-3 py-3 rounded-lg transition
          ${
            isActive
              ? "bg-[#426653] text-white"
              : "text-gray-300 hover:bg-[#365b47] hover:text-white"
          }`
        }
      >
        <span className="relative shrink-0">
          <Icon size={19} />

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

        {!isCollapsed && (
          <span className="flex-1 whitespace-nowrap">{item.label}</span>
        )}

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
          ${isCollapsed ? "lg:w-19" : "lg:w-65"}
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
          {/* OVERVIEW */}
          {renderNavigationItem({
            icon: RxDashboard,
            label: "Overview",
            path: "/admin",
          })}

          {/* GROUPS */}
          {navigationGroups.map((group) => {
            const GroupIcon = group.icon;
            const groupOpen = isGroupOpen(group);
            const groupActive = isGroupActive(group);

            return (
              <div key={group.label} className="space-y-1">
                {/* GROUP HEADER */}
                <button
                  type="button"
                  onClick={() => toggleGroup(group.label)}
                  title={isCollapsed ? group.label : ""}
                  aria-expanded={groupOpen}
                  className={`
  w-full flex items-center
  ${isCollapsed ? "justify-center" : ""}
  px-3 py-3 rounded-lg transition
  ${groupActive ? "text-white" : "text-gray-300 hover:text-white"}
  hover:bg-[#365b47]
`}
                >
                  <GroupIcon size={19} className="shrink-0" />

                  {!isCollapsed && (
                    <>
                      <span className="ml-3 flex-1 min-w-0 text-left whitespace-nowrap overflow-hidden text-ellipsis">
                        {group.label}
                      </span>

                      <FiChevronDown
                        size={16}
                        className={`ml-2 shrink-0 transition-transform duration-200 ${
                          groupOpen ? "rotate-180" : "rotate-0"
                        }`}
                      />
                    </>
                  )}
                </button>

                {/* SUBMENU */}
                {groupOpen && (
                  <div
                    className={`space-y-1 ${
                      isCollapsed ? "" : "ml-3 pl-3 border-l border-white/20"
                    }`}
                  >
                    {group.items.map((item) => renderNavigationItem(item))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* BOTTOM SECTION */}
        <div className="mt-auto pt-8">
          <div className="border-t border-white/20 pt-5 space-y-2">
            {/* SETTINGS */}
            <NavLink
              to="/admin/settings"
              onClick={onClose}
              title={isCollapsed ? "Settings" : ""}
              className={({ isActive }) =>
                `w-full flex items-center ${
                  isCollapsed ? "justify-center" : "gap-3"
                } px-3 py-3 rounded-lg transition ${
                  isActive
                    ? "bg-[#426653] text-white"
                    : "text-gray-300 hover:bg-[#365b47] hover:text-white"
                }`
              }
            >
              <FiSettings size={18} className="shrink-0" />

              {!isCollapsed && <span className="text-sm">Settings</span>}
            </NavLink>

            {/* HELP */}
            <button
              type="button"
              title={isCollapsed ? "Help & support" : ""}
              className={`w-full flex items-center ${
                isCollapsed ? "justify-center" : "gap-3"
              } px-3 py-3 text-gray-300 hover:bg-[#365b47]
              hover:text-white rounded-lg transition`}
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
              hover:text-white rounded-lg transition`}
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
