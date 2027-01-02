import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  FiBell,
  FiMessageCircle,
  FiCheck,
  FiCheckCircle,
  FiTrash2,
  FiPackage,
  FiCreditCard,
  FiShoppingBag,
  FiTruck,
  FiAlertCircle,
  FiChevronLeft,
  FiChevronRight,
  FiRefreshCw,
  FiInbox,
} from "react-icons/fi";

import { useAuth } from "../../context/useAuth";

import Navbar from "../../components/client/Navbar";
import Footer from "../../components/client/Footer";
import AdminLayout from "../../components/admin/AdminLayout";
import Topbar from "../../components/client/Topbar";

const API_BASE = "http://localhost:5001/api";

// ==========================================
// HELPERS
// ==========================================

const getNotificationIcon = (type) => {
  if (type?.includes("chat")) return FiMessageCircle;
  if (type?.includes("payment")) return FiCreditCard;
  if (type?.includes("shipped")) return FiTruck;
  if (type?.includes("order")) return FiShoppingBag;
  if (type?.includes("stock")) return FiPackage;

  return FiBell;
};

const formatDate = (date) => {
  if (!date) return "-";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return "-";

  return value.toLocaleString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const FILTERS = [
  { label: "All", value: "all" },
  { label: "Unread", value: "unread" },
  { label: "Read", value: "read" },
];

// ==========================================
// NOTIFICATION CENTER
// ==========================================

export default function NotificationCenter() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const isCustomer = user?.role === "customer";

  const backPath = isCustomer ? "/account" : "/admin";

  const backLabel = isCustomer
    ? "My Account"
    : "Dashboard";

  const [notifications, setNotifications] = useState([]);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    total_pages: 0,
  });

  const [unreadCount, setUnreadCount] = useState(0);
  const [activeFilter, setActiveFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");

  const getToken = () => localStorage.getItem("arkaz-token");

  // ==========================================
  // FETCH NOTIFICATIONS
  // ==========================================

  const fetchNotifications = useCallback(async (page = 1) => {
    const token = getToken();

    if (!token) {
      setError("Authentication token not found.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_BASE}/notifications?page=${page}&limit=20`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to load notifications."
        );
      }

      setNotifications(result.notifications || []);

      setPagination(
        result.pagination || {
          page: 1,
          limit: 20,
          total: 0,
          total_pages: 0,
        }
      );

      setUnreadCount(Number(result.unread_count || 0));
    } catch (err) {
      console.error("Notification fetch error:", err);
      setError(err.message || "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) return;

    const timer = setTimeout(() => {
      fetchNotifications(1);
    }, 0);

    return () => clearTimeout(timer);
  }, [isAuthenticated, user?.id, fetchNotifications]);

  // ==========================================
  // MARK ONE AS READ
  // ==========================================

  const handleMarkAsRead = async (notification) => {
    if (notification.is_read) return true;

    const token = getToken();

    if (!token) return false;

    try {
      setActionLoading(true);

      const response = await fetch(
        `${API_BASE}/notifications/${notification.id}/read`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to mark notification as read."
        );
      }

      setNotifications((previous) =>
        previous.map((item) =>
          String(item.id) === String(notification.id)
            ? {
                ...item,
                is_read: true,
                read_at:
                  result.notification?.read_at ||
                  new Date().toISOString(),
              }
            : item
        )
      );

      setUnreadCount((previous) =>
        Math.max(0, previous - 1)
      );

      return true;
    } catch (err) {
      console.error("Mark notification error:", err);
      alert(err.message || "Unable to update notification.");
      return false;
    } finally {
      setActionLoading(false);
    }
  };

  // ==========================================
  // MARK ALL AS READ
  // ==========================================

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || actionLoading) return;

    const token = getToken();

    if (!token) return;

    try {
      setActionLoading(true);

      const response = await fetch(
        `${API_BASE}/notifications/read-all`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to update notifications."
        );
      }

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          is_read: true,
          read_at: item.read_at || new Date().toISOString(),
        }))
      );

      setUnreadCount(0);
    } catch (err) {
      console.error("Mark all notifications error:", err);
      alert(err.message || "Unable to update notifications.");
    } finally {
      setActionLoading(false);
    }
  };

  // ==========================================
  // DELETE NOTIFICATION
  // ==========================================

  const handleDelete = async (notificationId) => {
    if (actionLoading) return;

    const token = getToken();

    if (!token) return;

    try {
      setActionLoading(true);

      const response = await fetch(
        `${API_BASE}/notifications/${notificationId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to delete notification."
        );
      }

      const deletedNotification = notifications.find(
        (item) => String(item.id) === String(notificationId)
      );

      const remainingNotifications = notifications.filter(
        (item) => String(item.id) !== String(notificationId)
      );

      setNotifications(remainingNotifications);

      setPagination((previous) => ({
        ...previous,
        total: Math.max(0, previous.total - 1),
      }));

      if (deletedNotification && !deletedNotification.is_read) {
        setUnreadCount((previous) =>
          Math.max(0, previous - 1)
        );
      }

      // Move to previous page if current page becomes empty.
      if (
        remainingNotifications.length === 0 &&
        pagination.page > 1
      ) {
        await fetchNotifications(pagination.page - 1);
      }
    } catch (err) {
      console.error("Delete notification error:", err);
      alert(err.message || "Unable to delete notification.");
    } finally {
      setActionLoading(false);
    }
  };

  // ==========================================
  // OPEN NOTIFICATION
  // ==========================================

  const handleOpenNotification = async (notification) => {
    if (actionLoading) return;

    if (!notification.is_read) {
      const success = await handleMarkAsRead(notification);

      if (!success) return;
    }

    const fallbackPath = isCustomer
      ? "/account/orders"
      : "/admin/orders";

    const targetPath =
      notification.link?.startsWith("/")
        ? notification.link
        : fallbackPath;

    navigate(targetPath);
  };

  // ==========================================
  // FILTER NOTIFICATIONS
  // ==========================================

  const filteredNotifications = notifications.filter((item) => {
    if (activeFilter === "unread") return !item.is_read;

    if (activeFilter === "read") return item.is_read;

    return true;
  });

  const getFilterCount = (filter) => {
    if (filter === "unread") return unreadCount;

    if (filter === "read") {
      return Math.max(0, pagination.total - unreadCount);
    }

    return pagination.total;
  };

  // ==========================================
  // PAGINATION
  // ==========================================

  const handlePageChange = (page) => {
    if (
      page < 1 ||
      page > pagination.total_pages ||
      page === pagination.page ||
      loading
    ) {
      return;
    }

    fetchNotifications(page);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // ==========================================
  // PAGE CONTENT
  // ==========================================

  const pageContent = (
    <div className="container mx-auto px-4 lg:px-8 py-8 lg:py-10">

      {/* PAGE HEADER */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6 mb-10">

        <div>
          {/* BACK BUTTON */}
          <button
            type="button"
            onClick={() => navigate(backPath)}
            className="inline-flex items-center gap-2 text-sm text-[#426653] hover:text-[#284333] transition mb-5"
          >
            <FiChevronLeft size={17} />
            Back to {backLabel}
          </button>

          <p className="text-xs uppercase tracking-[0.2em] text-[#858779] mb-3">
            Arkaz Studio
          </p>

          <h1 className="font-primary text-3xl md:text-4xl text-[#284333]">
            Notifications
          </h1>

          <p className="text-sm text-[#858779] mt-3 max-w-xl">
            Stay updated with your orders, payments, and important
            activities from Arkaz Studio.
          </p>
        </div>

        {/* REFRESH */}
        <button
          type="button"
          onClick={() => fetchNotifications(pagination.page)}
          disabled={loading}
          className="flex items-center justify-center gap-2 border border-[#deded3] px-5 py-3 text-sm text-[#284333] hover:bg-[#f4f4ef] transition disabled:opacity-50"
        >
          <FiRefreshCw
            size={15}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">

        {/* TOTAL */}
        <div className="bg-white border border-[#deded3] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#858779]">
              Total Notifications
            </p>

            <FiBell size={20} className="text-[#426653]" />
          </div>

          <h2 className="text-3xl font-semibold text-[#284333] mt-3">
            {pagination.total}
          </h2>
        </div>

        {/* UNREAD */}
        <div className="bg-white border border-[#deded3] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#858779]">
              Unread
            </p>

            <FiAlertCircle size={20} className="text-[#426653]" />
          </div>

          <h2 className="text-3xl font-semibold text-[#284333] mt-3">
            {unreadCount}
          </h2>
        </div>

        {/* READ */}
        <div className="bg-white border border-[#deded3] p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#858779]">
              Read
            </p>

            <FiCheckCircle size={20} className="text-[#426653]" />
          </div>

          <h2 className="text-3xl font-semibold text-[#284333] mt-3">
            {Math.max(0, pagination.total - unreadCount)}
          </h2>
        </div>
      </div>

      {/* NOTIFICATION PANEL */}
      <div className="bg-white border border-[#deded3]">

        {/* TOOLBAR */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 p-5 border-b border-[#deded3]">

          {/* FILTERS */}
          <div className="flex items-center gap-2 overflow-x-auto">
            {FILTERS.map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => setActiveFilter(filter.value)}
                className={`px-4 py-2 text-sm whitespace-nowrap transition ${
                  activeFilter === filter.value
                    ? "bg-[#284333] text-white"
                    : "bg-[#f4f4ef] text-[#62665d] hover:bg-[#e9ebe4]"
                }`}
              >
                {filter.label}

                <span className="ml-2 opacity-70">
                  {getFilterCount(filter.value)}
                </span>
              </button>
            ))}
          </div>

          {/* MARK ALL */}
          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={unreadCount === 0 || actionLoading}
            className="flex items-center justify-center gap-2 text-sm text-[#426653] hover:text-[#284333] disabled:text-gray-400 disabled:cursor-not-allowed transition"
          >
            <FiCheck size={16} />
            Mark all as read
          </button>
        </div>

        {/* CONTENT */}
        {loading ? (
          <div className="py-20 text-center">
            <FiRefreshCw
              size={25}
              className="animate-spin text-[#426653] mx-auto mb-4"
            />

            <p className="text-sm text-[#858779]">
              Loading notifications...
            </p>
          </div>
        ) : error ? (
          <div className="py-20 px-5 text-center">
            <FiAlertCircle
              size={30}
              className="text-red-400 mx-auto mb-4"
            />

            <p className="text-sm text-red-500 mb-4">
              {error}
            </p>

            <button
              type="button"
              onClick={() => fetchNotifications(pagination.page)}
              className="px-5 py-2 bg-[#284333] text-white text-sm hover:bg-[#365b47] transition"
            >
              Try Again
            </button>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="py-20 px-5 text-center">
            <div className="w-16 h-16 rounded-full bg-[#f4f4ef] flex items-center justify-center mx-auto mb-5">
              <FiInbox size={28} className="text-[#858779]" />
            </div>

            <h3 className="text-lg font-semibold text-[#284333]">
              {activeFilter === "unread"
                ? "You're all caught up!"
                : activeFilter === "read"
                  ? "No read notifications"
                  : "No notifications yet"}
            </h3>

            <p className="text-sm text-[#858779] mt-2">
              {activeFilter === "unread"
                ? "You have no unread notifications at the moment."
                : "Your notifications will appear here when there is activity."}
            </p>
          </div>
        ) : (
          <div>
            {filteredNotifications.map((notification) => {
              const NotificationIcon = getNotificationIcon(
                notification.type
              );

              return (
                <div
                  key={notification.id}
                  className={`group flex items-start gap-4 p-5 border-b border-[#f0f0e9] last:border-b-0 transition ${
                    notification.is_read
                      ? "bg-white"
                      : "bg-[#f7f8f4]"
                  }`}
                >
                  {/* ICON */}
                  <div className="w-11 h-11 rounded-full bg-[#e8ede7] text-[#365b47] flex items-center justify-center shrink-0">
                    <NotificationIcon size={19} />
                  </div>

                  {/* DETAILS */}
                  <div className="flex-1 min-w-0">

                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <h3 className="text-sm font-semibold text-[#284333]">
                        {notification.title}
                      </h3>

                      {!notification.is_read && (
                        <span className="w-2 h-2 rounded-full bg-[#426653]" />
                      )}
                    </div>

                    <p className="text-sm text-[#666b60] leading-relaxed">
                      {notification.message}
                    </p>

                    <p className="text-xs text-[#999b91] mt-3">
                      {formatDate(notification.created_at)}
                    </p>

                    <div className="flex flex-wrap items-center gap-4 mt-4">

                      {/* VIEW DETAILS */}
                      <button
                        type="button"
                        onClick={() =>
                          handleOpenNotification(notification)
                        }
                        disabled={actionLoading}
                        className="text-xs font-semibold text-[#426653] hover:text-[#284333] transition disabled:opacity-50"
                      >
                        View Details
                      </button>

                      {/* MARK AS READ */}
                      {!notification.is_read && (
                        <button
                          type="button"
                          onClick={() =>
                            handleMarkAsRead(notification)
                          }
                          disabled={actionLoading}
                          className="flex items-center gap-1 text-xs text-[#858779] hover:text-[#284333] transition disabled:opacity-50"
                        >
                          <FiCheck size={13} />
                          Mark as read
                        </button>
                      )}
                    </div>
                  </div>

                  {/* DELETE */}
                  <button
                    type="button"
                    onClick={() => handleDelete(notification.id)}
                    disabled={actionLoading}
                    title="Delete notification"
                    aria-label="Delete notification"
                    className="p-2 text-[#a3a49a] hover:text-red-500 hover:bg-red-50 rounded-sm transition shrink-0 disabled:opacity-50"
                  >
                    <FiTrash2 size={17} />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* PAGINATION */}
        {!loading &&
          !error &&
          pagination.total_pages > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-5 border-t border-[#deded3]">

              <p className="text-xs text-[#858779]">
                Page {pagination.page} of {pagination.total_pages}
                {" · "}
                {pagination.total} notifications
              </p>

              <div className="flex items-center gap-2">

                {/* PREVIOUS */}
                <button
                  type="button"
                  onClick={() =>
                    handlePageChange(pagination.page - 1)
                  }
                  disabled={pagination.page <= 1 || loading}
                  className="w-9 h-9 flex items-center justify-center border border-[#deded3] text-[#284333] hover:bg-[#f4f4ef] disabled:opacity-40 disabled:cursor-not-allowed transition"
                  aria-label="Previous page"
                >
                  <FiChevronLeft size={17} />
                </button>

                {/* PAGE NUMBERS */}
                {Array.from(
                  { length: pagination.total_pages },
                  (_, index) => index + 1
                )
                  .filter(
                    (page) =>
                      page === 1 ||
                      page === pagination.total_pages ||
                      Math.abs(page - pagination.page) <= 1
                  )
                  .map((page, index, pages) => (
                    <div
                      key={page}
                      className="flex items-center gap-2"
                    >
                      {index > 0 &&
                        pages[index - 1] !== page - 1 && (
                          <span className="text-[#858779] text-xs">
                            ...
                          </span>
                        )}

                      <button
                        type="button"
                        onClick={() => handlePageChange(page)}
                        disabled={loading}
                        className={`w-9 h-9 text-xs transition ${
                          pagination.page === page
                            ? "bg-[#284333] text-white"
                            : "border border-[#deded3] text-[#284333] hover:bg-[#f4f4ef]"
                        }`}
                      >
                        {page}
                      </button>
                    </div>
                  ))}

                {/* NEXT */}
                <button
                  type="button"
                  onClick={() =>
                    handlePageChange(pagination.page + 1)
                  }
                  disabled={
                    pagination.page >= pagination.total_pages ||
                    loading
                  }
                  className="w-9 h-9 flex items-center justify-center border border-[#deded3] text-[#284333] hover:bg-[#f4f4ef] disabled:opacity-40 disabled:cursor-not-allowed transition"
                  aria-label="Next page"
                >
                  <FiChevronRight size={17} />
                </button>
              </div>
            </div>
          )}
      </div>
    </div>
  );

  // ==========================================
  // CUSTOMER LAYOUT
  // ==========================================

  if (isCustomer) {
    return (
      <>
        <Topbar />
        <Navbar />

        <main className="min-h-screen bg-[#fffefa]">
          {pageContent}
        </main>

        <Footer />
      </>
    );
  }

  // ==========================================
  // ADMIN / OWNER LAYOUT
  // ==========================================

  return (
    <AdminLayout>
      {pageContent}
    </AdminLayout>
  );
}
