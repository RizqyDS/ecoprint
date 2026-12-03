import { NavLink } from "react-router-dom";
import { RxDashboard } from "react-icons/rx";
import { LuBoxes } from "react-icons/lu";
import { PiShoppingCart } from "react-icons/pi";
import { FaRegUser } from "react-icons/fa";
import { MdOutlineReport } from "react-icons/md";
import { MdOutlineDiscount } from "react-icons/md";

const navigation = [
  {
    icon: RxDashboard,
    label: "Overview",
    path: "/admin",
  },
  {
    icon: PiShoppingCart,
    label: "Orders & bookings",
    path: "/admin/orders",
  },
  {
    icon: LuBoxes,
    label: "Products",
    path: "/admin/products",
  },
  {
    icon: FaRegUser,
    label: "Customers",
    path: "/admin/customers",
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

export default function AdminSidebar() {
  return (
    <aside className="w-56 bg-[#284d3b] text-white p-5 h-screen sticky top-0 self-start overflow-y-auto shrink-0">
      {/* LOGO */}
      <h1 className="text-2xl font-primary mb-10">ecoprint</h1>

      <p className="text-xs text-gray-300 mb-6">STUDIO ADMIN</p>

      {/* NAVIGATION */}
      <nav className="space-y-2 text-sm">
        {navigation.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/admin"}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-3 rounded transition ${
                  isActive
                    ? "bg-[#426653] text-white"
                    : "text-gray-300 hover:bg-[#365b47]"
                }`
              }
            >
              {typeof item.icon === "string" ? (
                <span>{item.icon}</span>
              ) : (
                <Icon size={18} />
              )}
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}
