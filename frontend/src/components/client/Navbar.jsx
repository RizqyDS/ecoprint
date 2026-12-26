import { useEffect, useState, useContext } from "react";
import { NavLink, Link, useNavigate } from "react-router-dom";

import {
  FiSearch,
  FiShoppingBag,
  FiHeart,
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

  const { user, isAuthenticated, logout } = useAuth();

  const wishlist = useContext(WishlistContext);

  const wishlistCount =
    user?.role === "customer"
      ? wishlist?.wishlistCount || 0
      : 0;

  const navigate = useNavigate();

  const [store, setStore] = useState(
    cachedStoreSettings || {
      store_name: "Arkaz",
      logo_url: "",
    }
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(false);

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
    logout();
    navigate("/");
  };

  // CUSTOMER AVATAR
  const renderCustomerAvatar = () => {
    if (user?.role !== "customer") return null;

    return (
      <Link
        to="/account"
        className="flex items-center gap-2 text-secondary hover:text-background transition"
        aria-label="My Account"
        title="My Account"
      >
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
      </Link>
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
                  <p className="text-sm font-medium truncate">
                    {product.name}
                  </p>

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

          {/* USER ACTIONS */}
          <div className="flex items-center gap-4 lg:gap-6 shrink-0">

            {!isAuthenticated ? (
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
            ) : user?.role === "customer" ? (
              <>
                {/* CUSTOMER AVATAR */}
                <div className="hidden sm:block">
                  {renderCustomerAvatar()}
                </div>

                {/* MOBILE CUSTOMER ACCOUNT ICON */}
                <Link
                  to="/account"
                  className="sm:hidden text-secondary hover:text-background transition"
                  aria-label="My Account"
                >
                  {user?.avatar_url ? (
                    <img
                      src={user.avatar_url}
                      alt={user?.name || "Customer"}
                      className="w-8 h-8 rounded-full object-cover border border-secondary/40"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-[#365b47] border border-secondary/40 flex items-center justify-center text-background text-xs font-semibold">
                      {getInitials(user?.name)}
                    </div>
                  )}
                </Link>
              </>
            ) : (
              <Link
                to="/admin"
                className="hidden sm:block cursor-pointer text-sm text-secondary hover:text-background transition"
              >
                Admin Portal
              </Link>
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

                <span className="text-xs">
                  ({wishlistCount})
                </span>
              </Link>
            )}

            {/* LOGOUT */}
            {isAuthenticated && (
              <button
                type="button"
                onClick={handleLogout}
                className="hidden sm:block text-sm text-secondary hover:text-background transition"
              >
                Log out
              </button>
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
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}