
import { useEffect, useState, useContext } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiHeart } from "react-icons/fi";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";

import Topbar from "../../../components/client/Topbar";
import Navbar from "../../../components/client/Navbar";
import Footer from "../../../components/client/Footer";

import ProductSort from "./ProductSort";
import ProductTabs from "./ProductTabs";
import ProductFilter from "./ProductFilter";

import { WishlistContext } from "../../../context/wishlistContext";
import { useAuth } from "../../../context/useAuth";

const API_URL = "http://localhost:5001/api";

const formatPrice = (price) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(price || 0));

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

    if (typeof firstImage === "string") return firstImage;
    if (firstImage?.url) return firstImage.url;
  }

  return product.image_url || "";
};

export default function Products() {
  const shouldReduceMotion = useReducedMotion();
  const navigate = useNavigate();

  const { user, isAuthenticated } = useAuth();
  const wishlist = useContext(WishlistContext);

  const { isFavorite, toggleWishlist } = wishlist || {};

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  const [activeTab, setActiveTab] = useState("all");
  const [sortOption, setSortOption] = useState("default");
  const [selectedMaterials, setSelectedMaterials] = useState([]);

  const [priceRange, setPriceRange] = useState({
    min: 0,
    max: 0,
  });

  // FETCH PRODUCTS FROM DATABASE
  useEffect(() => {
    const controller = new AbortController();

    const fetchProducts = async () => {
      try {
        setLoading(true);
        setFetchError("");

        const response = await fetch(`${API_URL}/products`, {
          signal: controller.signal,
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Failed to load products.");
        }

        const productList = Array.isArray(result.products)
          ? result.products
          : [];

        setProducts(productList);

        const highestPrice = productList.reduce(
          (highest, product) =>
            Math.max(highest, Number(product.price) || 0),
          0,
        );

        setPriceRange({
          min: 0,
          max: highestPrice,
        });
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Fetch products error:", error);
          setFetchError(error.message);
          setProducts([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchProducts();

    return () => controller.abort();
  }, []);

  // TOGGLE WISHLIST
  const handleToggleWishlist = async (productId) => {
    if (!isAuthenticated || user?.role !== "customer") {
      navigate("/customer/login");
      return;
    }

    if (!toggleWishlist) {
      console.error("Wishlist context is not available.");
      return;
    }

    try {
      await toggleWishlist(productId);
    } catch (error) {
      console.error("Wishlist error:", error);
      alert(error.message || "Unable to update wishlist.");
    }
  };

  // FILTER PRODUCTS
  const filteredProducts = products.filter((product) => {
    const matchTab =
      activeTab === "all" || product.category === activeTab;

    const matchMaterial =
      selectedMaterials.length === 0 ||
      selectedMaterials.includes(product.material);

    const matchPrice =
      Number(product.price) >= priceRange.min &&
      Number(product.price) <= priceRange.max;

    return matchTab && matchMaterial && matchPrice;
  });

  // SORT PRODUCTS
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    switch (sortOption) {
      case "a-z":
        return a.name.localeCompare(b.name);

      case "z-a":
        return b.name.localeCompare(a.name);

      case "price-high-low":
        return Number(b.price) - Number(a.price);

      case "price-low-high":
        return Number(a.price) - Number(b.price);

      default:
        return 0;
    }
  });

  const highestPrice = products.reduce(
    (highest, product) =>
      Math.max(highest, Number(product.price) || 0),
    0,
  );

  return (
    <>
      <Topbar />
      <Navbar />

      {/* HERO SECTION */}
      <section className="bg-support">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-10 py-10">
            <motion.div
              className="flex flex-col gap-3 w-full lg:w-1/2"
              initial={shouldReduceMotion ? false : { opacity: 0, x: -35 }}
              animate={shouldReduceMotion ? {} : { opacity: 1, x: 0 }}
              transition={{
                duration: 0.8,
                ease: "easeOut",
              }}
            >
              <div className="text-[12px] text-[#858779] mb-7 flex flex-wrap items-center gap-2">
                <Link
                  to="/"
                  className="hover:text-secondary hover:underline transition"
                >
                  Home
                </Link>

                <span>/</span>
                <p>Shop</p>
              </div>

              <h1 className="text-5xl md:text-6xl xl:text-7xl font-primary text-secondary mt-5">
                Naturally one of a kind.
              </h1>

              <p className="mt-5 leading-7">
                Botanical pieces for your wardrobe, your home, your everyday.
                Printed with real leaves. Made to be loved for years.
              </p>
            </motion.div>

            <motion.div
              className="w-full lg:w-1/2 overflow-hidden"
              initial={shouldReduceMotion ? false : { opacity: 0, scale: 1.05 }}
              animate={shouldReduceMotion ? {} : { opacity: 1, scale: 1 }}
              transition={{
                duration: 1.1,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <img
                src="./src/assets/product.png"
                alt="Product collection"
                className="w-full h-87.5 md:h-100 object-cover"
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* PRODUCT SECTION */}
      <section className="bg-primary py-10">
        <div className="container mx-auto px-4 lg:px-8">
          {/* TABS & SORTING */}
          <motion.div
            className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-5 mb-8"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
            whileInView={shouldReduceMotion ? {} : { opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <ProductTabs
              activeTab={activeTab}
              setActiveTab={setActiveTab}
            />

            <div className="flex items-center gap-2">
              <label htmlFor="product-sort">Sort By:</label>

              <ProductSort
                sortOption={sortOption}
                setSortOption={setSortOption}
              />
            </div>
          </motion.div>

          {/* FILTER + PRODUCT LIST */}
          <div className="flex flex-col md:flex-row gap-10">
            {/* FILTER SIDEBAR */}
            <motion.div
              className="md:w-64 shrink-0"
              initial={shouldReduceMotion ? false : { opacity: 0, x: -25 }}
              whileInView={shouldReduceMotion ? {} : { opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
            >
              <ProductFilter
                selectedMaterials={selectedMaterials}
                setSelectedMaterials={setSelectedMaterials}
                priceRange={priceRange}
                setPriceRange={setPriceRange}
                maxPrice={highestPrice}
              />
            </motion.div>

            {/* PRODUCT LIST */}
            <div className="flex-1 min-w-0">
              <motion.div
                className="flex items-center justify-between mb-6"
                layout
              >
                <p className="text-sm text-gray-500">
                  {loading
                    ? "Loading products..."
                    : `Showing ${sortedProducts.length} products`}
                </p>
              </motion.div>

              {/* LOADING */}
              {loading ? (
                <div className="py-20 text-center text-sm text-gray-500">
                  Loading products from database...
                </div>
              ) : fetchError ? (
                <div className="py-20 text-center">
                  <h2 className="text-xl font-semibold">
                    Unable to load products
                  </h2>

                  <p className="text-gray-500 mt-2">{fetchError}</p>
                </div>
              ) : sortedProducts.length > 0 ? (
                <motion.div
                  layout
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-20"
                >
                  <AnimatePresence mode="popLayout">
                    {sortedProducts.map((product, index) => {
                      const image = getProductImage(product);
                      const favorite = isFavorite?.(product.id) || false;

                      return (
                        <motion.div
                          key={product.id}
                          layout
                          initial={
                            shouldReduceMotion
                              ? false
                              : { opacity: 0, y: 25 }
                          }
                          animate={{
                            opacity: 1,
                            y: 0,
                          }}
                          exit={
                            shouldReduceMotion
                              ? {}
                              : { opacity: 0, scale: 0.95 }
                          }
                          transition={{
                            duration: 0.45,
                            delay: shouldReduceMotion ? 0 : index * 0.07,
                            ease: "easeOut",
                            layout: { duration: 0.35 },
                          }}
                          className="group flex flex-col"
                        >
                          {/* PRODUCT IMAGE + WISHLIST */}
                          <div className="relative">
                            <Link to={`/products/${product.id}`}>
                              <div className="overflow-hidden rounded-2xl bg-[#ebe7dc]">
                                {image ? (
                                  <motion.img
                                    src={image}
                                    alt={product.name}
                                    className="w-full aspect-4/5 object-cover"
                                    whileHover={
                                      shouldReduceMotion
                                        ? {}
                                        : { scale: 1.05 }
                                    }
                                    transition={{
                                      duration: 0.6,
                                      ease: "easeOut",
                                    }}
                                  />
                                ) : (
                                  <div className="w-full aspect-4/5 flex items-center justify-center text-sm text-gray-500">
                                    No image available
                                  </div>
                                )}
                              </div>
                            </Link>

                            {/* WISHLIST BUTTON */}
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleWishlist(product.id)
                              }
                              aria-label={
                                favorite
                                  ? "Remove from wishlist"
                                  : "Add to wishlist"
                              }
                              title={
                                favorite
                                  ? "Remove from Wishlist"
                                  : "Add to Wishlist"
                              }
                              className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-white/95 shadow-md flex items-center justify-center hover:scale-110 transition-all duration-300"
                            >
                              <FiHeart
                                size={19}
                                className={`transition-colors duration-300 ${
                                  favorite
                                    ? "fill-red-500 text-red-500"
                                    : "text-[#432828]"
                                }`}
                              />
                            </button>
                          </div>

                          {/* PRODUCT INFORMATION */}
                          <Link to={`/products/${product.id}`}>
                            <h2 className="mt-3 font-medium text-secondary group-hover:opacity-70 transition duration-300">
                              {product.name}
                            </h2>
                          </Link>

                          <p className="mt-1 text-secondary">
                            {formatPrice(product.price)}
                          </p>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </motion.div>
              ) : (
                <motion.div
                  className="py-20 text-center"
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                >
                  <h2 className="text-xl font-semibold">
                    No products found
                  </h2>

                  <p className="text-gray-500 mt-2">
                    Try changing your filters.
                  </p>
                </motion.div>
              )}
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}
