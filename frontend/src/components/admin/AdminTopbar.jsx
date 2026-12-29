import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import {
  FiSearch,
  FiBell,
  FiChevronDown,
  FiMenu,
} from "react-icons/fi";

const API_BASE = "http://localhost:5001/api";

export default function AdminTopbar({ onMenuClick }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [unreadCount, setUnreadCount] = useState(0);

  // PAGE TITLE
  const pageTitles = {
    "/admin": "Overview",
    "/admin/products": "Products",
    "/admin/orders": "Orders & Bookings",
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

  const pageTitle =
    pageTitles[location.pathname] || "Admin";

  // FETCH UNREAD NOTIFICATION COUNT
  useEffect(() => {
    let isMounted = true;

    const fetchUnreadCount = async () => {
      const token = localStorage.getItem("arkaz-token");

      if (!token) return;

      try {
        const response = await fetch(
          `${API_BASE}/notifications/unread-count`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) return;

        const result = await response.json();

        if (isMounted) {
          setUnreadCount(
            Number(result.unread_count || 0)
          );
        }
      } catch (error) {
        console.error(
          "Admin notification count error:",
          error
        );
      }
    };

    fetchUnreadCount();

    const interval = setInterval(fetchUnreadCount, 30000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const handleNotificationClick = () => {
    navigate("/notifications");
  };

  return (
    <header className="w-full bg-[#fffefa] border-b border-[#deded3] px-5 lg:px-8 py-4">
      <div className="flex items-center justify-between gap-4">

        {/* LEFT SECTION */}
        <div className="flex items-center gap-3">

          {/* MOBILE MENU */}
          <button
            type="button"
            onClick={onMenuClick}
            className="lg:hidden flex items-center justify-center w-9 h-9 rounded-md text-[#284d3b] hover:bg-gray-100 transition"
            aria-label="Open sidebar"
          >
            <FiMenu size={22} />
          </button>

          {/* PAGE TITLE */}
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
            <FiSearch
              size={17}
              className="text-[#858779]"
            />

            <input
              type="text"
              placeholder="Search..."
              className="w-32 lg:w-44 bg-transparent text-sm text-[#284333] outline-none placeholder:text-[#a3a395]"
            />
          </div>

          {/* NOTIFICATION */}
          <button
            type="button"
            onClick={handleNotificationClick}
            aria-label={`Notifications${
              unreadCount > 0
                ? `, ${unreadCount} unread`
                : ""
            }`}
            title="View Notifications"
            className="relative p-2 text-[#526354] hover:text-[#284d3b] transition"
          >
            <FiBell size={20} />

            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#b87942] text-white text-[10px] font-semibold flex items-center justify-center border border-[#fffefa]">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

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
