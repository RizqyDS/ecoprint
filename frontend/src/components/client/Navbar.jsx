import { NavLink, Link } from "react-router-dom";
import { FiSearch, FiShoppingBag } from "react-icons/fi";

const navigation = [
  { name: "Products", path: "/products" },
  { name: "About", path: "/story" },
  { name: "Process", path: "/process" },
  { name: "Journal", path: "/journal" },
];

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 bg-primary text-secondary border-b border-white/10 shadow-sm">
      <div className="container mx-auto px-4 lg:px-8">
        <div className="min-h-19 flex items-center justify-between gap-6">

          {/* LOGO & NAVIGATION */}
          <div className="flex items-center gap-12 shrink-0">

            {/* LOGO */}
            <Link to="/" className="flex items-center">
              <h1 className="text-3xl font-semibold tracking-tight text-secondary">
                Arkaz
                <span className="text-secondary ml-2">.</span>
              </h1>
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

          {/* SEARCH BAR */}
          <div className="flex-1 max-w-162.5 hidden md:block">
            <div className="flex items-center gap-3 bg-[#eeede7] text-[#777873] px-4 py-3 rounded-sm">
              <FiSearch size={19} />

              <input
                type="text"
                placeholder="Find your ecoprint products"
                className="w-full bg-transparent outline-none text-sm text-[#292c27] placeholder:text-[#85857f]"
              />

              <span className="text-xs whitespace-nowrap">⌘ K</span>
            </div>
          </div>

          {/* USER ACTIONS */}
          <div className="flex items-center gap-4 lg:gap-6 shrink-0">

            {/* LOGIN */}
            <button
              type="button"
              className="hidden sm:block cursor-pointer text-sm text-secondary hover:text-background transition"
            >
              Log in
            </button>

            {/* REGISTER */}
            <button
              type="button"
              className="hidden sm:block border cursor-pointer border-secondary text-secondary px-5 py-3 rounded-sm text-sm hover:bg-secondary hover:text-primary transition"
            >
              Register
            </button>

            {/* SHOPPING BAG */}
            <Link
              to="/checkout"
              className="flex items-center gap-3 text-secondary hover:text-background transition"
              aria-label="Shopping bag"
            >
              <FiShoppingBag size={20} />
              <span className="text-xs">(0)</span>
            </Link>
          </div>
        </div>

        {/* MOBILE NAVIGATION */}
        <div className="md:hidden pb-4 space-y-4">

          {/* MOBILE SEARCH */}
          <div className="flex items-center gap-3 bg-[#eeede7] text-[#777873] px-4 py-3 rounded-sm">
            <FiSearch size={18} />

            <input
              type="text"
              placeholder="Find your ecoprint products"
              className="w-full bg-transparent outline-none text-sm text-[#292c27]"
            />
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
          </nav>
        </div>
      </div>
    </header>
  );
}