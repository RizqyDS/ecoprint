import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  FiSearch,
  FiBell,
  FiChevronDown,
  FiMenu,
  FiShoppingBag,
  FiCreditCard,
  FiTruck,
  FiMessageCircle,
  FiTag,
  FiStar,
  FiInfo,
  FiArrowRight,
} from "react-icons/fi";

const API_BASE = "http://localhost:5001/api";

const getNotificationIcon = (type) => {
  if (type?.includes("order")) return FiShoppingBag;
  if (type?.includes("payment")) return FiCreditCard;
  if (type?.includes("shipment")) return FiTruck;
  if (type?.includes("review")) return FiStar;
  if (type?.includes("discount")) return FiTag;
  if (type?.includes("chat")) return FiMessageCircle;

  return FiInfo;
};

const formatNotificationTime = (date) => {
  if (!date) return "";

  const now = new Date();
  const notificationDate = new Date(date);

  if (Number.isNaN(notificationDate.getTime())) return "";

  const diff = Math.max(0, now - notificationDate);
  const minutes = Math.floor(diff / 60000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);

  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);

  if (days < 7) return `${days}d ago`;

  return notificationDate.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export default function AdminTopbar({ onMenuClick }) {
  const location = useLocation();
  const navigate = useNavigate();

  const notificationRef = useRef(null);
  const closeTimeoutRef = useRef(null);

  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [markingId, setMarkingId] = useState(null);

  const pageTitles = {
    "/admin": "Overview",
    "/admin/products": "Products",
    "/admin/orders": "Orders & Bookings",
    "/admin/chat": "Live Chat",
    "/admin/customers": "Customers",
    "/admin/reports": "Sales & Reports",
    "/admin/sales": "Sales & Reports",
    "/admin/discounts": "Discounts",
    "/admin/reviews": "Reviews",
    "/admin/stock-movements": "Stock Movements",
    "/admin/inventory-adjustment": "Inventory Adjustment",
    "/admin/inventory-overview": "Inventory Overview",
    "/admin/settings": "Settings",
    "/notifications": "Notifications",
  };

  const pageTitle = pageTitles[location.pathname] || "Admin";

  const getAuthHeaders = useCallback(() => {
    const token = localStorage.getItem("arkaz-token");

    return {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };
  }, []);

  // FETCH UNREAD COUNT
  const fetchUnreadCount = useCallback(async () => {
    const token = localStorage.getItem("arkaz-token");
    if (!token) return;

    try {
      const response = await fetch(
        `${API_BASE}/notifications/unread-count`,
        {
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) return;

      const result = await response.json();

      setUnreadCount(Number(result.unread_count || 0));
    } catch (error) {
      console.error("Admin notification count error:", error);
    }
  }, [getAuthHeaders]);

  // FETCH RECENT NOTIFICATIONS
  const fetchNotifications = useCallback(async () => {
    const token = localStorage.getItem("arkaz-token");
    if (!token) return;

    setLoadingNotifications(true);

    try {
      const response = await fetch(
        `${API_BASE}/notifications?limit=5`,
        {
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch notifications.");
      }

      const result = await response.json();

      setNotifications(result.notifications || []);
      setUnreadCount(Number(result.unread_count || 0));
    } catch (error) {
      console.error("Fetch notifications error:", error);
    } finally {
      setLoadingNotifications(false);
    }
  }, [getAuthHeaders]);

  // INITIAL FETCH + BACKUP POLLING
  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchUnreadCount();
    }, 0);

    const interval = setInterval(fetchUnreadCount, 30000);

    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
    };
  }, [fetchUnreadCount]);

  // OPEN DROPDOWN
  const openNotifications = () => {
    clearTimeout(closeTimeoutRef.current);

    setShowNotifications(true);
    fetchNotifications();
  };

  // CLOSE DROPDOWN
  const closeNotifications = () => {
    clearTimeout(closeTimeoutRef.current);

    closeTimeoutRef.current = setTimeout(() => {
      setShowNotifications(false);
    }, 180);
  };

  // MARK ONE AS READ
  const handleMarkAsRead = async (notification) => {
    if (notification.is_read || markingId === notification.id) {
      return;
    }

    setMarkingId(notification.id);

    try {
      const response = await fetch(
        `${API_BASE}/notifications/${notification.id}/read`,
        {
          method: "PATCH",
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to mark notification as read.");
      }

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notification.id
            ? { ...item, is_read: true }
            : item
        )
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));

      if (notification.link) {
        navigate(notification.link);
        setShowNotifications(false);
      }
    } catch (error) {
      console.error("Mark notification as read error:", error);
    } finally {
      setMarkingId(null);
    }
  };

  // MARK ALL AS READ
  const handleMarkAllAsRead = async () => {
    if (unreadCount === 0) return;

    try {
      const response = await fetch(
        `${API_BASE}/notifications/read-all`,
        {
          method: "PATCH",
          headers: getAuthHeaders(),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to mark all notifications as read.");
      }

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          is_read: true,
        }))
      );

      setUnreadCount(0);
    } catch (error) {
      console.error("Mark all notifications error:", error);
    }
  };

  const handleViewAll = () => {
    setShowNotifications(false);
    navigate("/notifications");
  };

  // CLOSE DROPDOWN WHEN CLICKING OUTSIDE
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setShowNotifications(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // CLEANUP TIMEOUT
  useEffect(() => {
    return () => {
      clearTimeout(closeTimeoutRef.current);
    };
  }, []);

  return (
    <header className="w-full bg-[#fffefa] border-b border-[#deded3] px-5 lg:px-8 py-4">
      <div className="flex items-center justify-between gap-4">

        {/* LEFT SECTION */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            className="lg:hidden flex items-center justify-center w-9 h-9 rounded-md text-[#284d3b] hover:bg-gray-100 transition"
            aria-label="Open sidebar"
          >
            <FiMenu size={22} />
          </button>

          <div>
            <div className="flex items-center gap-2 text-xs text-[#858779] mb-1">
              <span>Studio Admin</span>
              <span>/</span>
              <span className="text-[#426653]">
                {pageTitle}
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT SECTION */}
        <div className="flex items-center gap-3 lg:gap-5">

          {/* SEARCH BAR */}
          <div className="hidden md:flex items-center gap-2 bg-[#f6f5ef] px-3 py-2 rounded-lg">
            <FiSearch size={17} className="text-[#858779]" />

            <input
              type="text"
              placeholder="Search..."
              className="w-32 lg:w-44 bg-transparent text-sm text-[#284333] outline-none placeholder:text-[#a3a395]"
            />
          </div>

          {/* NOTIFICATION */}
          <div
            ref={notificationRef}
            className="relative"
            onMouseEnter={openNotifications}
            onMouseLeave={closeNotifications}
          >
            <button
              type="button"
              onClick={() => {
                if (showNotifications) {
                  setShowNotifications(false);
                } else {
                  openNotifications();
                }
              }}
              aria-label={`Notifications${
                unreadCount > 0
                  ? `, ${unreadCount} unread`
                  : ""
              }`}
              aria-expanded={showNotifications}
              className="relative p-2 text-[#526354] hover:text-[#284d3b] transition"
            >
              <FiBell size={20} />

              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#b87942] text-white text-[10px] font-semibold flex items-center justify-center border border-[#fffefa]">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            {/* DROPDOWN */}
            {showNotifications && (
              <div
                className="absolute right-0 top-full pt-3 w-[min(360px,calc(100vw-32px))] z-50"
              >
                <div className="bg-[#fffefa] border border-[#deded3] rounded-xl shadow-xl overflow-hidden">

                  {/* HEADER */}
                  <div className="px-4 py-3 border-b border-[#eeeDE5] flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-[#284333]">
                        Notifications
                      </h3>

                      <p className="text-xs text-[#858779] mt-0.5">
                        {unreadCount} unread notifications
                      </p>
                    </div>

                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllAsRead}
                        className="text-xs text-[#426653] hover:text-[#284333] font-medium transition"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  {/* NOTIFICATION LIST */}
                  <div className="max-h-[360px] overflow-y-auto">

                    {loadingNotifications ? (
                      <div className="py-10 text-center">
                        <div className="w-6 h-6 border-2 border-[#426653] border-t-transparent rounded-full animate-spin mx-auto" />

                        <p className="text-xs text-[#858779] mt-3">
                          Loading notifications...
                        </p>
                      </div>
                    ) : notifications.length === 0 ? (
                      <div className="py-10 text-center">
                        <FiBell
                          size={25}
                          className="mx-auto text-[#b5b5a9]"
                        />

                        <p className="text-sm text-[#526354] mt-3">
                          No notifications yet
                        </p>

                        <p className="text-xs text-[#a3a395] mt-1">
                          You're all caught up!
                        </p>
                      </div>
                    ) : (
                      notifications.map((notification) => {
                        const NotificationIcon = getNotificationIcon(
                          notification.type
                        );

                        return (
                          <button
                            key={notification.id}
                            type="button"
                            disabled={markingId === notification.id}
                            onClick={() =>
                              handleMarkAsRead(notification)
                            }
                            className={`w-full flex items-start gap-3 px-4 py-3 text-left border-b border-[#f0efe8] hover:bg-[#f8f8f2] transition ${
                              !notification.is_read
                                ? "bg-[#f7f8f2]"
                                : "bg-[#fffefa]"
                            }`}
                          >
                            <div className="w-9 h-9 shrink-0 rounded-full bg-[#e8eddf] flex items-center justify-center text-[#426653]">
                              <NotificationIcon size={17} />
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <p className="text-sm font-medium text-[#284333] leading-snug">
                                  {notification.title}
                                </p>

                                {!notification.is_read && (
                                  <span className="w-2 h-2 shrink-0 rounded-full bg-[#b87942] mt-1.5" />
                                )}
                              </div>

                              <p className="text-xs text-[#73796e] mt-1 line-clamp-2 leading-relaxed">
                                {notification.message}
                              </p>

                              <p className="text-[10px] text-[#a3a395] mt-2">
                                {formatNotificationTime(
                                  notification.created_at
                                )}
                              </p>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* FOOTER */}
                  <button
                    type="button"
                    onClick={handleViewAll}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 text-xs font-semibold text-[#426653] hover:bg-[#f6f5ef] transition"
                  >
                    View all notifications
                    <FiArrowRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* DIVIDER */}
          <div className="hidden sm:block h-8 w-px bg-[#deded3]" />

          {/* ADMIN PROFILE */}
          <button
            type="button"
            className="flex items-center gap-2 lg:gap-3"
          >
            <div className="w-9 h-9 rounded-full bg-[#e8eddf] flex items-center justify-center text-sm font-semibold text-[#284d3b]">
              A
            </div>

            <div className="hidden sm:block text-left">
              <p className="text-sm font-medium text-[#284333]">
                Admin
              </p>

              <p className="text-xs text-[#858779]">
                Studio Owner
              </p>
            </div>

            <FiChevronDown
              size={16}
              className="hidden sm:block text-[#858779]"
            />
          </button>
        </div>
      </div>
    </header>
  );
}