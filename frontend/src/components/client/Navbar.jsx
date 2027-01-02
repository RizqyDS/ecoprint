import { useEffect, useState, useContext, useCallback } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";

import {
  FiSearch,
  FiShoppingBag,
  FiHeart,
  FiBell,
  FiUser,
  FiLogOut,
  FiPackage,
  FiStar,
  FiTrash2,
  FiChevronDown,
  FiMessageCircle,
} from "react-icons/fi";

import { useCart } from "../../context/useCart";
import { useAuth } from "../../context/useAuth";
import { WishlistContext } from "../../context/wishlistContext";

const API_BASE = "http://localhost:5001/api";

// Cache store settings
let cachedStoreSettings = null;
let storeSettingsPromise = null;

let cachedProducts = null;
let productsPromise = null;

const navigation = [
  { name: "Products", path: "/products" },
  { name: "About", path: "/story" },
  { name: "Process", path: "/process" },
  { name: "Journal", path: "/journal" },
];

const formatCurrency = (price) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(price || 0));
};

const formatNotificationDate = (date) => {
  if (!date) return "";

  const notificationDate = new Date(date);

  if (Number.isNaN(notificationDate.getTime())) return "";

  return notificationDate.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getProductImage = (product) => {
  let gallery = product.image_gallery;

  if (typeof gallery === "string") {
    try {
      gallery = JSON.parse(gallery);
    } catch {
      gallery = [];
    }
  }

  if (Array.isArray(gallery) && gallery.length > 0) {
    const firstImage = gallery[0];

    if (typeof firstImage === "string") {
      return firstImage;
    }

    if (firstImage?.url) {
      return firstImage.url;
    }
  }

  return product.image_url || "";
};

const getInitials = (name) => {
  if (!name) return "U";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
};

const loadStoreSettings = async () => {
  if (cachedStoreSettings) return cachedStoreSettings;

  if (!storeSettingsPromise) {
    storeSettingsPromise = fetch(`${API_BASE}/settings/public`)
      .then(async (response) => {
        const result = await response.json();

        if (!response.ok) {
          throw new Error("Failed to load store settings.");
        }

        cachedStoreSettings = {
          store_name: result.settings?.store_name || "Arkaz",
          logo_url: result.settings?.logo_url || "",
        };

        return cachedStoreSettings;
      })
      .catch((error) => {
        storeSettingsPromise = null;
        throw error;
      });
  }

  return storeSettingsPromise;
};

const loadProducts = async () => {
  if (cachedProducts) return cachedProducts;

  if (!productsPromise) {
    productsPromise = fetch(`${API_BASE}/products`)
      .then(async (response) => {
        const result = await response.json();

        if (!response.ok) {
          throw new Error("Failed to load products.");
        }

        cachedProducts = result.products || [];
        return cachedProducts;
      })
      .catch((error) => {
        productsPromise = null;
        throw error;
      });
  }

  return productsPromise;
};

export default function Navbar() {
  const { cartCount, clearCart } = useCart();

  const { user, isAuthenticated, logout, socket } = useAuth();

  const wishlist = useContext(WishlistContext);

  const wishlistCount =
    user?.role === "customer" ? wishlist?.wishlistCount || 0 : 0;

  const navigate = useNavigate();

  const [store, setStore] = useState(
    cachedStoreSettings || {
      store_name: "Arkaz",
      logo_url: "",
    },
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(false);

  // PROFILE DROPDOWN
  const [profileOpen, setProfileOpen] = useState(false);

  // NOTIFICATION STATES
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationLoading, setNotificationLoading] = useState(false);

  // CUSTOMER CHAT STATES
  const [chatUnreadCount, setChatUnreadCount] = useState(0);

  // LOAD STORE SETTINGS
  useEffect(() => {
    let isMounted = true;

    loadStoreSettings()
      .then((settings) => {
        if (isMounted) {
          setStore(settings);
        }
      })
      .catch((error) => {
        console.error("Navbar store settings error:", error);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  // SEARCH PRODUCTS
  useEffect(() => {
    const keyword = searchQuery.trim().toLowerCase();

    if (keyword.length < 2) {
      return;
    }

    let isMounted = true;

    const timer = setTimeout(async () => {
      try {
        setSearchLoading(true);
        setSearchError(false);

        const products = await loadProducts();

        if (!isMounted) return;

        const filteredProducts = products
          .filter((product) => {
            const searchableText = [
              product.name,
              product.description,
              product.material,
              product.category,
            ]
              .filter(Boolean)
              .join(" ")
              .toLowerCase();

            return searchableText.includes(keyword);
          })
          .slice(0, 5);

        setSearchResults(filteredProducts);
      } catch (error) {
        console.error("Product search error:", error);

        if (isMounted) {
          setSearchResults([]);
          setSearchError(true);
        }
      } finally {
        if (isMounted) {
          setSearchLoading(false);
        }
      }
    }, 250);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  // FETCH NOTIFICATIONS
  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      setTimeout(() => {
        setNotifications([]);
        setUnreadCount(0);
      }, 0);

      return;
    }

    let isMounted = true;

    const fetchNotifications = async () => {
      try {
        const token = localStorage.getItem("arkaz-token");

        if (!token) return;

        const response = await fetch(
          `${API_BASE}/notifications?page=1&limit=10`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Failed to fetch notifications.");
        }

        if (isMounted) {
          setNotifications(result.notifications || []);
          setUnreadCount(Number(result.unread_count || 0));
        }
      } catch (error) {
        console.error("Notification fetch error:", error);
      }
    };

    fetchNotifications();

    const interval = setInterval(fetchNotifications, 30000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [isAuthenticated, user?.id]);

  // FETCH CUSTOMER CHAT UNREAD COUNT
  const fetchChatUnreadCount = useCallback(async () => {
    if (!isAuthenticated || user?.role !== "customer") {
      setChatUnreadCount(0);
      return;
    }

    try {
      const token = localStorage.getItem("arkaz-token");

      if (!token) return;

      const response = await fetch(`${API_BASE}/chat/conversations`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to fetch chat conversations.",
        );
      }

      const conversations = result.conversations || [];

      const totalUnread = conversations.reduce((total, conversation) => {
        return total + Number(conversation.unread_count || 0);
      }, 0);

      setChatUnreadCount(totalUnread);
    } catch (error) {
      console.error("Chat unread count error:", error);
    }
  }, [isAuthenticated, user?.role]);

  // INITIAL CHAT COUNT + POLLING
  useEffect(() => {
    if (!isAuthenticated || user?.role !== "customer") {
      setTimeout(() => {
        setChatUnreadCount(0);
      }, 0);

      return;
    }

    const timer = setTimeout(() => {
      fetchChatUnreadCount();
    }, 0);

    const interval = setInterval(fetchChatUnreadCount, 10000);

    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [isAuthenticated, user?.role, user?.id, fetchChatUnreadCount]);

  // REAL-TIME CHAT EVENTS
  useEffect(() => {
    if (!socket || user?.role !== "customer") return;

    const handleChatUpdate = () => {
      fetchChatUnreadCount();
    };

    socket.on("conversation:new", handleChatUpdate);
    socket.on("conversation:updated", handleChatUpdate);
    socket.on("conversation:read", handleChatUpdate);
    socket.on("conversation:closed", handleChatUpdate);
    socket.on("message:new", handleChatUpdate);

    return () => {
      socket.off("conversation:new", handleChatUpdate);
      socket.off("conversation:updated", handleChatUpdate);
      socket.off("conversation:read", handleChatUpdate);
      socket.off("conversation:closed", handleChatUpdate);
      socket.off("message:new", handleChatUpdate);
    };
  }, [socket, user?.role, fetchChatUnreadCount]);

  const handleSearchKeyDown = (event) => {
    if (event.key === "Escape") {
      setSearchQuery("");
    }

    if (event.key === "Enter" && searchResults.length > 0) {
      navigate(`/products/${searchResults[0].id}`);
      setSearchQuery("");
    }
  };

  const handleResultClick = () => {
    setSearchQuery("");
  };

  const handleLogout = () => {
    clearCart();
    setProfileOpen(false);
    setNotificationOpen(false);
    logout();
    navigate("/");
  };

  // MARK ONE NOTIFICATION AS READ
  const handleNotificationClick = async (notification) => {
    const token = localStorage.getItem("arkaz-token");

    if (!token) return;

    const wasUnread = !notification.is_read;

    if (wasUnread) {
      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notification.id ? { ...item, is_read: true } : item,
        ),
      );

      setUnreadCount((previous) => Math.max(0, previous - 1));
    }

    setNotificationOpen(false);

    try {
      if (wasUnread) {
        const response = await fetch(
          `${API_BASE}/notifications/${notification.id}/read`,
          {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        if (!response.ok) {
          throw new Error("Failed to mark notification as read.");
        }
      }

      if (notification.link?.startsWith("/")) {
        navigate(notification.link);
      } else if (user?.role === "customer") {
        navigate("/account/orders");
      } else {
        navigate("/admin/orders");
      }
    } catch (error) {
      console.error("Notification action error:", error);

      if (wasUnread) {
        setNotifications((previous) =>
          previous.map((item) =>
            item.id === notification.id ? { ...item, is_read: false } : item,
          ),
        );

        setUnreadCount((previous) => previous + 1);
      }
    }
  };

  // MARK ALL NOTIFICATIONS AS READ
  const handleMarkAllRead = async () => {
    const token = localStorage.getItem("arkaz-token");

    if (!token || unreadCount === 0) return;

    try {
      setNotificationLoading(true);

      const response = await fetch(`${API_BASE}/notifications/read-all`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to mark all notifications as read.",
        );
      }

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          is_read: true,
        })),
      );

      setUnreadCount(0);
    } catch (error) {
      console.error("Mark all notifications error:", error);
      alert("Unable to mark notifications as read. Please try again.");
    } finally {
      setNotificationLoading(false);
    }
  };

  // DELETE NOTIFICATION
  const handleDeleteNotification = async (event, notificationId) => {
    event.stopPropagation();

    const token = localStorage.getItem("arkaz-token");

    if (!token) return;

    const notification = notifications.find(
      (item) => item.id === notificationId,
    );

    if (!notification) return;

    try {
      const response = await fetch(
        `${API_BASE}/notifications/${notificationId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to delete notification.");
      }

      setNotifications((previous) =>
        previous.filter((item) => item.id !== notificationId),
      );

      if (!notification.is_read) {
        setUnreadCount((previous) => Math.max(0, previous - 1));
      }
    } catch (error) {
      console.error("Delete notification error:", error);
      alert("Unable to delete notification. Please try again.");
    }
  };

  // CUSTOMER AVATAR
  const renderCustomerAvatar = () => {
    if (user?.role !== "customer") return null;

    return (
      <div className="flex items-center gap-2 text-secondary">
        <div className="w-9 h-9 rounded-full overflow-hidden border border-secondary/40 bg-[#365b47] flex items-center justify-center shrink-0">
          {user?.avatar_url ? (
            <img
              src={user.avatar_url}
              alt={user?.name || "Customer"}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-xs font-semibold text-background">
              {getInitials(user?.name)}
            </span>
          )}
        </div>

        <span className="hidden xl:block text-sm whitespace-nowrap">
          {user?.name?.split(" ")[0] || "My Account"}
        </span>

        <FiChevronDown className="hidden xl:block" size={14} />
      </div>
    );
  };

  // PROFILE DROPDOWN
  const renderProfileDropdown = () => {
    if (!isAuthenticated) return null;

    return (
      <div
        className="relative"
        onMouseEnter={() => setProfileOpen(true)}
        onMouseLeave={() => setProfileOpen(false)}
      >
        <button
          type="button"
          onClick={() => setProfileOpen((previous) => !previous)}
          className="flex items-center gap-2 text-secondary hover:text-background transition"
          aria-label="Open profile menu"
          aria-expanded={profileOpen}
        >
          {user?.role === "customer" ? (
            renderCustomerAvatar()
          ) : (
            <>
              <div className="w-9 h-9 rounded-full border border-secondary/40 bg-[#365b47] flex items-center justify-center">
                <FiUser size={18} />
              </div>

              <span className="hidden sm:block text-sm whitespace-nowrap">
                {user?.name?.split(" ")[0] || "Admin"}
              </span>

              <FiChevronDown size={14} />
            </>
          )}
        </button>

        {profileOpen && (
          <div className="absolute right-0 top-full pt-3 w-56 z-[110]">
            <div className="bg-white text-[#292c27] shadow-xl border border-gray-200 rounded-sm overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-100">
                <p className="text-sm font-semibold truncate">
                  {user?.name || "User"}
                </p>

                <p className="text-xs text-gray-500 truncate mt-1">
                  {user?.email}
                </p>
              </div>

              {user?.role === "customer" ? (
                <>
                  <Link
                    to="/account"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-[#f4f4ef] transition"
                  >
                    <FiUser size={16} />
                    My Account
                  </Link>

                  <Link
                    to="/account/orders"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-[#f4f4ef] transition"
                  >
                    <FiPackage size={16} />
                    Order Details
                  </Link>

                  <Link
                    to="/account/reviews"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-[#f4f4ef] transition"
                  >
                    <FiStar size={16} />
                    My Reviews
                  </Link>
                </>
              ) : (
                <Link
                  to="/admin"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-[#f4f4ef] transition"
                >
                  <FiUser size={16} />
                  Admin Portal
                </Link>
              )}

              <div className="border-t border-gray-100">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-600 hover:bg-red-50 transition"
                >
                  <FiLogOut size={16} />
                  Log Out
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // NOTIFICATION DROPDOWN
  const renderNotificationDropdown = () => {
    if (!notificationOpen) return null;

    return (
      <div className="absolute right-0 top-full pt-3 w-[340px] max-w-[calc(100vw-32px)] z-[110]">
        <div className="bg-white text-[#292c27] shadow-xl border border-gray-200 rounded-sm overflow-hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-4 border-b border-gray-100">
            <div>
              <h3 className="text-sm font-semibold">Notifications</h3>

              <p className="text-xs text-gray-500 mt-1">
                {unreadCount > 0
                  ? `${unreadCount} unread notifications`
                  : "You're all caught up"}
              </p>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                disabled={notificationLoading}
                className="text-xs text-[#365b47] hover:underline whitespace-nowrap disabled:opacity-50"
              >
                {notificationLoading ? "Loading..." : "Mark all as read"}
              </button>
            )}
          </div>

          <div className="max-h-[380px] overflow-y-auto">
            {notifications.length > 0 ? (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`relative flex items-start gap-3 px-4 py-4 border-b border-gray-100 last:border-b-0 transition ${
                    notification.is_read ? "bg-white" : "bg-[#f4f6f1]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleNotificationClick(notification)}
                    className="flex items-start gap-3 flex-1 min-w-0 text-left"
                  >
                    <div className="w-9 h-9 rounded-full bg-[#e8ede7] text-[#365b47] flex items-center justify-center shrink-0">
                      <FiBell size={17} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold truncate">
                          {notification.title}
                        </p>

                        {!notification.is_read && (
                          <span className="w-2 h-2 rounded-full bg-[#365b47] shrink-0" />
                        )}
                      </div>

                      <p className="text-xs text-gray-600 leading-relaxed mt-1 line-clamp-2">
                        {notification.message}
                      </p>

                      <p className="text-[11px] text-gray-400 mt-2">
                        {formatNotificationDate(notification.created_at)}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={(event) =>
                      handleDeleteNotification(event, notification.id)
                    }
                    className="text-gray-400 hover:text-red-500 transition p-1 shrink-0"
                    aria-label="Delete notification"
                    title="Delete notification"
                  >
                    <FiTrash2 size={15} />
                  </button>
                </div>
              ))
            ) : (
              <div className="py-12 px-4 text-center">
                <FiBell size={28} className="mx-auto text-gray-300 mb-3" />

                <p className="text-sm font-medium text-gray-600">
                  No notifications yet
                </p>

                <p className="text-xs text-gray-400 mt-1">
                  Your notifications will appear here.
                </p>
              </div>
            )}
          </div>

          {notifications.length > 0 && (
            <div className="border-t border-gray-100 px-4 py-3">
              <Link
                to="/notifications"
                onClick={() => setNotificationOpen(false)}
                className="block text-xs text-center font-semibold text-[#365b47] hover:text-[#284333] transition"
              >
                View All Notifications
              </Link>
            </div>
          )}
        </div>
      </div>
    );
  };

  // SEARCH RESULTS
  const renderSearchResults = () => {
    if (searchQuery.trim().length < 2) return null;

    return (
      <div className="absolute top-full left-0 right-0 mt-2 bg-white text-[#292c27] rounded-sm shadow-xl border border-gray-200 overflow-hidden z-[100]">
        {searchLoading ? (
          <p className="px-4 py-5 text-sm text-gray-500 text-center">
            Searching products...
          </p>
        ) : searchError ? (
          <p className="px-4 py-5 text-sm text-red-500 text-center">
            Unable to search products. Please try again.
          </p>
        ) : searchResults.length > 0 ? (
          <>
            {searchResults.map((product) => (
              <Link
                key={product.id}
                to={`/products/${product.id}`}
                onClick={handleResultClick}
                className="flex items-center gap-4 px-4 py-3 hover:bg-[#f4f4ef] transition border-b border-gray-100 last:border-b-0"
              >
                <div className="w-14 h-14 shrink-0 bg-[#eeede7] overflow-hidden rounded-sm">
                  {getProductImage(product) ? (
                    <img
                      src={getProductImage(product)}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                      No image
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{product.name}</p>

                  <p className="text-xs text-gray-500 mt-1 capitalize">
                    {product.material || product.category || "Arkaz Product"}
                  </p>

                  <p className="text-sm font-semibold mt-1">
                    {formatCurrency(product.price)}
                  </p>
                </div>
              </Link>
            ))}
          </>
        ) : (
          <p className="px-4 py-5 text-sm text-gray-500 text-center">
            No products found for "{searchQuery}".
          </p>
        )}
      </div>
    );
  };

  return (
    <header className="sticky top-0 z-50 bg-primary text-secondary border-b border-white/10 shadow-sm">
      <div className="container mx-auto px-4 lg:px-8">
        <div className="min-h-19 flex items-center justify-between gap-6">
          {/* LOGO & NAVIGATION */}
          <div className="flex items-center gap-12 shrink-0">
            <Link to="/" className="flex items-center gap-3">
              {store.logo_url ? (
                <img
                  src={store.logo_url}
                  alt={store.store_name}
                  className="h-10 max-w-28 object-contain"
                />
              ) : (
                <h1 className="text-3xl font-semibold tracking-tight text-secondary">
                  {store.store_name}
                  <span className="text-secondary ml-1">.</span>
                </h1>
              )}

              {store.logo_url && (
                <span className="text-lg font-semibold tracking-tight text-secondary">
                  {store.store_name}
                </span>
              )}
            </Link>

            {/* DESKTOP NAVIGATION */}
            <nav className="hidden lg:flex items-center gap-7">
              {navigation.map((item, index) => (
                <NavLink
                  key={`${item.name}-${index}`}
                  to={item.path}
                  className={({ isActive }) =>
                    `text-sm whitespace-nowrap transition ${
                      isActive
                        ? "text-secondary underline underline-offset-4 decoration-2 decoration-secondary"
                        : "text-secondary hover:text-background"
                    }`
                  }
                >
                  {item.name}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* DESKTOP SEARCH */}
          <div className="relative flex-1 max-w-162.5 hidden md:block">
            <div className="flex items-center gap-3 bg-[#eeede7] text-[#777873] px-4 py-3 rounded-sm">
              <FiSearch size={19} />

              <input
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Find your ecoprint products"
                autoComplete="off"
                aria-label="Search products"
                className="w-full bg-transparent outline-none text-sm text-[#292c27] placeholder:text-[#85857f]"
              />

              <span className="text-xs whitespace-nowrap">⌘ K</span>
            </div>

            {renderSearchResults()}
          </div>

          {/* CUSTOMER CHAT */}
          {user?.role === "customer" && (
            <Link
              to="/account/chat"
              onClick={() => setNotificationOpen(false)}
              className="relative flex items-center justify-center text-secondary hover:text-background transition"
              aria-label={
                chatUnreadCount > 0
                  ? `${chatUnreadCount} unread chat messages`
                  : "Customer chat"
              }
              title="Chat with Arkaz"
            >
              <FiMessageCircle size={21} />

              {chatUnreadCount > 0 && (
                <span className="absolute -top-2 -right-2 min-w-4 h-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-semibold flex items-center justify-center">
                  {chatUnreadCount > 99 ? "99+" : chatUnreadCount}
                </span>
              )}
            </Link>
          )}

          {/* NOTIFICATIONS */}
          {isAuthenticated && (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotificationOpen((previous) => !previous);
                  setProfileOpen(false);
                }}
                className="relative flex items-center justify-center text-secondary hover:text-background transition"
                aria-label={`${unreadCount} unread notifications`}
                aria-expanded={notificationOpen}
              >
                <FiBell size={21} />

                {unreadCount > 0 && (
                  <span className="absolute -top-2 -right-2 min-w-4 h-4 px-1 rounded-full bg-red-500 text-white text-[9px] font-semibold flex items-center justify-center">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>

              {renderNotificationDropdown()}
            </div>
          )}

          {/* WISHLIST - CUSTOMER ONLY */}
          {user?.role === "customer" && (
            <Link
              to="/wishlist"
              className="relative flex items-center gap-2 text-secondary hover:text-background transition"
              aria-label={`Wishlist with ${wishlistCount} items`}
              title="My Wishlist"
            >
              <FiHeart size={21} />

              <span className="text-xs">({wishlistCount})</span>
            </Link>
          )}

          {/* SHOPPING BAG */}
          <Link
            to="/cart"
            className="flex items-center gap-3 text-secondary hover:text-background transition"
            aria-label={`Shopping bag with ${cartCount} items`}
          >
            <FiShoppingBag size={20} />
            <span className="text-xs">({cartCount})</span>
          </Link>

          {/* USER ACTIONS */}
          <div className="flex items-center gap-4 lg:gap-6 shrink-0">
            {/* LOGIN & REGISTER */}
            {!isAuthenticated && (
              <>
                <Link
                  to="/customer/login"
                  className="hidden sm:block cursor-pointer text-sm text-secondary hover:text-background transition"
                >
                  Log in
                </Link>

                <Link
                  to="/register"
                  className="hidden sm:block border border-secondary text-secondary px-5 py-3 rounded-sm text-sm hover:bg-secondary hover:text-primary transition"
                >
                  Register
                </Link>
              </>
            )}

            {/* PROFILE DROPDOWN */}
            {isAuthenticated && (
              <div className="hidden sm:block">{renderProfileDropdown()}</div>
            )}

            {/* MOBILE PROFILE */}
            {isAuthenticated && (
              <div className="sm:hidden relative">
                <button
                  type="button"
                  onClick={() => setProfileOpen((previous) => !previous)}
                  className="flex items-center text-secondary"
                  aria-label="Open profile menu"
                >
                  {user?.avatar_url && user?.role === "customer" ? (
                    <img
                      src={user.avatar_url}
                      alt={user?.name || "Customer"}
                      className="w-8 h-8 rounded-full object-cover border border-secondary/40"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-[#365b47] border border-secondary/40 flex items-center justify-center text-background">
                      <FiUser size={16} />
                    </div>
                  )}
                </button>

                {profileOpen && (
                  <div className="absolute right-0 top-full pt-3 w-56 z-[110]">
                    <div className="bg-white text-[#292c27] shadow-xl border border-gray-200 rounded-sm overflow-hidden">
                      <div className="px-4 py-3 border-b border-gray-100">
                        <p className="text-sm font-semibold truncate">
                          {user?.name}
                        </p>

                        <p className="text-xs text-gray-500 truncate mt-1">
                          {user?.email}
                        </p>
                      </div>

                      {user?.role === "customer" ? (
                        <>
                          <Link
                            to="/account"
                            onClick={() => setProfileOpen(false)}
                            className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-[#f4f4ef]"
                          >
                            <FiUser size={16} />
                            My Account
                          </Link>

                          <Link
                            to="/account/orders"
                            onClick={() => setProfileOpen(false)}
                            className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-[#f4f4ef]"
                          >
                            <FiPackage size={16} />
                            Order Details
                          </Link>

                          <Link
                            to="/account/reviews"
                            onClick={() => setProfileOpen(false)}
                            className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-[#f4f4ef]"
                          >
                            <FiStar size={16} />
                            My Reviews
                          </Link>
                        </>
                      ) : (
                        <Link
                          to="/admin"
                          onClick={() => setProfileOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-[#f4f4ef]"
                        >
                          <FiUser size={16} />
                          Admin Portal
                        </Link>
                      )}

                      <div className="border-t border-gray-100">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full flex items-center gap-3 px-4 py-3 text-sm text-red-600 hover:bg-red-50"
                        >
                          <FiLogOut size={16} />
                          Log Out
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* MOBILE NAVIGATION */}
        <div className="md:hidden pb-4 space-y-4">
          {/* MOBILE SEARCH */}
          <div className="relative">
            <div className="flex items-center gap-3 bg-[#eeede7] text-[#777873] px-4 py-3 rounded-sm">
              <FiSearch size={18} />

              <input
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Find your ecoprint products"
                autoComplete="off"
                aria-label="Search products"
                className="w-full bg-transparent outline-none text-sm text-[#292c27]"
              />
            </div>

            {renderSearchResults()}
          </div>

          {/* MOBILE LINKS */}
          <nav className="flex items-center gap-5 overflow-x-auto">
            {navigation.map((item, index) => (
              <NavLink
                key={`${item.name}-mobile-${index}`}
                to={item.path}
                className={({ isActive }) =>
                  `text-xs whitespace-nowrap transition ${
                    isActive
                      ? "text-secondary underline underline-offset-4 decoration-secondary"
                      : "text-secondary hover:text-background"
                  }`
                }
              >
                {item.name}
              </NavLink>
            ))}

            {user?.role === "customer" && (
              <>
                <NavLink
                  to="/account/chat"
                  className={({ isActive }) =>
                    `text-xs whitespace-nowrap transition ${
                      isActive
                        ? "text-secondary underline underline-offset-4 decoration-secondary"
                        : "text-secondary hover:text-background"
                    }`
                  }
                >
                  Chat
                  {chatUnreadCount > 0 && ` (${chatUnreadCount})`}
                </NavLink>

                <NavLink
                  to="/wishlist"
                  className={({ isActive }) =>
                    `text-xs whitespace-nowrap transition ${
                      isActive
                        ? "text-secondary underline underline-offset-4 decoration-secondary"
                        : "text-secondary hover:text-background"
                    }`
                  }
                >
                  Wishlist ({wishlistCount})
                </NavLink>
              </>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}
