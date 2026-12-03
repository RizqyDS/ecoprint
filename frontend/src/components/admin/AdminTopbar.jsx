import { useLocation } from "react-router-dom";

import {
  FiSearch,
  FiBell,
  FiChevronDown,
  FiMenu,
} from "react-icons/fi";

export default function AdminTopbar() {
  const location = useLocation();

  // PAGE TITLE
  const pageTitles = {
    "/admin": "Overview",
    "/admin/products": "Products",
    "/admin/orders": "Orders & Bookings",
    "/admin/customers": "Customers",
    "/admin/reports": "Sales & Reports",
    "/admin/discounts": "Discounts",
  };

  const pageTitle = pageTitles[location.pathname] || "Admin";

  return (
    <header className="w-full bg-[#fffefa] border-b border-[#deded3] px-5 lg:px-8 py-4">

      <div className="flex items-center justify-between gap-4">

        {/* LEFT SECTION */}
        <div className="flex items-center gap-3">

          {/* MOBILE MENU */}
          <button
            type="button"
            aria-label="Open sidebar"
            className="lg:hidden text-[#284d3b] text-xl hover:text-[#426653] transition"
          >
            <FiMenu />
          </button>

          {/* PAGE TITLE */}
          <div>
            <div className="flex items-center gap-2 text-xs text-[#858779] mb-1">
              <span>Studio Admin</span>
              <span>/</span>
              <span className="text-[#426653]">{pageTitle}</span>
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
            aria-label="Notifications"
            className="relative p-2 text-[#526354] hover:text-[#284d3b] transition"
          >
            <FiBell size={20} />

            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#b87942] border border-[#fffefa]" />
          </button>

          {/* DIVIDER */}
          <div className="hidden sm:block h-8 w-px bg-[#deded3]" />

          {/* ADMIN PROFILE */}
          <button
            type="button"
            className="flex items-center gap-2 lg:gap-3"
          >

            {/* AVATAR */}
            <div className="w-9 h-9 rounded-full bg-[#e8eddf] flex items-center justify-center text-sm font-semibold text-[#284d3b]">
              A
            </div>

            {/* ADMIN INFO */}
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
