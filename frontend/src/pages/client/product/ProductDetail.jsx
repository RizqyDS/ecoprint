import { useEffect, useState, useContext } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { motion, AnimatePresence, useReducedMotion } from "motion/react";

import Navbar from "../../../components/client/Navbar";
import Footer from "../../../components/client/Footer";
import Topbar from "../../../components/client/Topbar";

import { useCart } from "../../../context/useCart";
import { useAuth } from "../../../context/useAuth";
import { WishlistContext } from "../../../context/wishlistContext";

import rating from "../../../assets/icons/rating.svg";

import {
  FiArrowUpRight,
  FiMaximize2,
  FiMinus,
  FiPlus,
  FiTruck,
  FiPackage,
  FiFeather,
  FiShoppingBag,
  FiCheck,
  FiHeart,
} from "react-icons/fi";

const API_URL = "http://localhost:5001/api";

// CATEGORY LABEL
const categoryLabels = {
  wear: "Wear & Carry",
  home: "Home & Living",
  gift: "Gift Card",
};

// MATERIAL LABEL
const materialLabels = {
  silk: "Silk",
  linen: "Linen",
  "organic-cotton": "Organic Cotton",
  "handmade-paper": "Handmade Paper",
};

// FORMAT PRICE
const formatPrice = (price) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(price || 0));
};

// PRODUCT DESCRIPTION
const getProductStory = (product) => {
  if (product.description) {
    return product.description;
  }

  return "Thoughtfully made botanical pieces, crafted by hand using natural materials and leaves gathered from nature.";
};

// GET PRODUCT IMAGES
const getProductImages = (product) => {
  if (!product) return [];

  let gallery = product.image_gallery;

  if (typeof gallery === "string") {
    try {
      gallery = JSON.parse(gallery);
    } catch {
      gallery = [];
    }
  }

  const galleryImages = Array.isArray(gallery)
    ? gallery
        .map((image) => {
          if (typeof image === "string") return image;
          return image?.url;
        })
        .filter(Boolean)
    : [];

  if (galleryImages.length > 0) {
    return [...new Set(galleryImages)];
  }

  return product.image_url ? [product.image_url] : [];
};

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();

  const { addToCart } = useCart();
  const { user, isAuthenticated } = useAuth();

  const wishlist = useContext(WishlistContext);

  const {
    isFavorite,
    toggleWishlist,
  } = wishlist || {};

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  const [selectedImage, setSelectedImage] = useState(null);
  const [isZoomOpen, setIsZoomOpen] = useState(false);

  const [quantity, setQuantity] = useState(1);
  const [openAccordion, setOpenAccordion] = useState("materials");

  const [cartMessage, setCartMessage] = useState("");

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

  // CHECK FAVORITE STATUS
  const checkFavorite = (productId) => {
    if (user?.role !== "customer") return false;

    return isFavorite?.(productId) || false;
  };

  // FETCH PRODUCT AND RELATED PRODUCTS
  useEffect(() => {
    const controller = new AbortController();

    const fetchProducts = async () => {
      try {
        setLoading(true);
        setFetchError("");

        const [productResponse, productsResponse] = await Promise.all([
          fetch(`${API_URL}/products/${id}`, {
            signal: controller.signal,
          }),
          fetch(`${API_URL}/products`, {
            signal: controller.signal,
          }),
        ]);

        const productData = await productResponse.json();

        if (!productResponse.ok || !productData.success) {
          throw new Error(
            productData.message || "Failed to load product."
          );
        }

        const currentProduct = productData.product;

        setProduct(currentProduct);
        setQuantity(1);
        setSelectedImage(null);
        setCartMessage("");

        // RELATED PRODUCTS
        if (productsResponse.ok) {
          const productsData = await productsResponse.json();

          if (
            productsData.success &&
            Array.isArray(productsData.products)
          ) {
            const related = productsData.products
              .filter(
                (item) =>
                  String(item.id) !== String(currentProduct.id)
              )
              .slice(0, 3);

            setRelatedProducts(related);
          } else {
            setRelatedProducts([]);
          }
        } else {
          setRelatedProducts([]);
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Fetch product error:", error);
          setFetchError(error.message);
          setProduct(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchProducts();

    return () => controller.abort();
  }, [id]);

  // LOADING
  if (loading) {
    return (
      <>
        <Topbar />
        <Navbar />

        <div className="min-h-[60vh] flex items-center justify-center bg-primary">
          <p className="text-sm text-[#858779]">
            Loading product...
          </p>
        </div>

        <Footer />
      </>
    );
  }

  // PRODUCT NOT FOUND
  if (!product) {
    return (
      <>
        <Topbar />
        <Navbar />

        <div className="min-h-[60vh] flex flex-col items-center justify-center bg-primary px-4">
          <h1 className="text-3xl font-primary text-secondary">
            Product not found
          </h1>

          <p className="text-gray-500 mt-3 text-center">
            {fetchError ||
              "Sorry, this product is currently unavailable."}
          </p>

          <Link
            to="/products"
            className="mt-6 px-6 py-3 bg-secondary text-white hover:bg-[#365b47] transition"
          >
            Back to Products
          </Link>
        </div>

        <Footer />
      </>
    );
  }

  // PRODUCT IMAGES
  const images = getProductImages(product);

  const mainImage = selectedImage || images[0] || "";

  // PRODUCT INFORMATION
  const category =
    categoryLabels[product.category] || product.category;

  const material =
    materialLabels[product.material] || product.material;

  const productType = product.product_type
    ? product.product_type.replaceAll("-", " ")
    : "";

  const stock = Number(product.stock) || 0;

  // QUANTITY
  const decreaseQuantity = () => {
    setQuantity((prev) => Math.max(1, prev - 1));
  };

  const increaseQuantity = () => {
    setQuantity((prev) =>
      Math.min(stock, prev + 1)
    );
  };

  // ADD TO CART
  const handleAddToCart = () => {
    if (stock <= 0) return;

    addToCart(product, quantity);

    setCartMessage(`${product.name} added to your cart.`);

    window.setTimeout(() => {
      setCartMessage("");
    }, 3000);
  };

  // ORDER
  const handleOrder = () => {
    if (stock <= 0) return;

    addToCart(product, quantity);
    navigate("/cart");
  };

  // ACCORDION
  const toggleAccordion = (section) => {
    setOpenAccordion((prev) =>
      prev === section ? null : section
    );
  };

  const accordionItems = [
    {
      id: "materials",
      title: "Materials & dimensions",
      content: (
        <p>
          100% {material || "natural material"}. Botanical contact
          print with carefully selected natural leaves. Naturally
          dyed and hand-finished with care.
        </p>
      ),
    },
    {
      id: "care",
      title: "Care for your piece",
      content: (
        <p>
          Gently hand wash cold with pH-neutral soap. Dry in the
          shade. Avoid bleach and prolonged direct sunlight to
          preserve the natural colors.
        </p>
      ),
    },
    {
      id: "shipping",
      title: "Shipping & returns",
      content: (
        <p>
          Ships in 2–3 business days. Delivery usually takes 3–5
          business days. Unused pieces may be returned within 14
          days, subject to store policy.
        </p>
      ),
    },
  ];

  // ANIMATION SETTINGS
  const fadeUp = {
    hidden: {
      opacity: 0,
      y: 25,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.65,
        ease: "easeOut",
      },
    },
  };

  const fadeLeft = {
    hidden: {
      opacity: 0,
      x: -30,
    },
    visible: {
      opacity: 1,
      x: 0,
      transition: {
        duration: 0.7,
        ease: "easeOut",
      },
    },
  };

  const fadeRight = {
    hidden: {
      opacity: 0,
      x: 30,
    },
    visible: {
      opacity: 1,
      x: 0,
      transition: {
        duration: 0.7,
        ease: "easeOut",
      },
    },
  };

  return (
    <>
      <Topbar />
      <Navbar />

      {/* PRODUCT DETAIL */}
      <section className="bg-primary pt-8 pb-14">
        <div className="container mx-auto px-4 lg:px-8">

          {/* BREADCRUMB */}
          <motion.div
            variants={fadeUp}
            initial={shouldReduceMotion ? false : "hidden"}
            animate="visible"
            className="text-[11px] text-[#858779] mb-7 flex flex-wrap items-center gap-2"
          >
            <Link to="/" className="hover:text-secondary transition">
              Home
            </Link>

            <span>/</span>

            <Link
              to="/products"
              className="hover:text-secondary transition"
            >
              Shop
            </Link>

            <span>/</span>

            <span>{product.name}</span>
          </motion.div>

          {/* MAIN PRODUCT GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10">

            {/* LEFT - PRODUCT GALLERY */}
            <motion.div
              variants={fadeLeft}
              initial={shouldReduceMotion ? false : "hidden"}
              animate="visible"
            >

              {/* MAIN IMAGE */}
              <div className="relative bg-[#ebe7dc] overflow-hidden">

                {mainImage ? (
                  <AnimatePresence mode="wait">
                    <motion.img
                      key={mainImage}
                      src={mainImage}
                      alt={product.name}
                      onClick={() => setIsZoomOpen(true)}
                      initial={
                        shouldReduceMotion
                          ? false
                          : { opacity: 0, scale: 1.03 }
                      }
                      animate={{ opacity: 1, scale: 1 }}
                      exit={
                        shouldReduceMotion
                          ? {}
                          : { opacity: 0, scale: 0.98 }
                      }
                      transition={{ duration: 0.4 }}
                      className="w-full h-87.5 sm:h-120 lg:h-135 object-cover cursor-zoom-in"
                    />
                  </AnimatePresence>
                ) : (
                  <div className="w-full h-87.5 sm:h-120 lg:h-135 flex items-center justify-center">
                    <p className="text-sm text-[#858779]">
                      No product image available
                    </p>
                  </div>
                )}

                {/* ONE OF A KIND LABEL */}
                <div className="absolute top-4 left-4 bg-[#fffefa] px-4 py-2">
                  <span className="text-[10px] uppercase tracking-wider text-[#526354]">
                    One of a kind
                  </span>
                </div>

                {/* MAIN PRODUCT WISHLIST BUTTON */}
                <motion.button
                  type="button"
                  onClick={() => handleToggleWishlist(product.id)}
                  whileHover={
                    shouldReduceMotion ? {} : { scale: 1.1 }
                  }
                  whileTap={
                    shouldReduceMotion ? {} : { scale: 0.9 }
                  }
                  className="absolute top-4 right-4 z-10 w-11 h-11 rounded-full bg-[#fffefa] shadow-md flex items-center justify-center hover:bg-[#f5f1e8] transition"
                  aria-label={
                    checkFavorite(product.id)
                      ? "Remove from wishlist"
                      : "Add to wishlist"
                  }
                  title={
                    checkFavorite(product.id)
                      ? "Remove from wishlist"
                      : "Add to wishlist"
                  }
                >
                  <FiHeart
                    size={20}
                    className={`transition-colors duration-300 ${
                      checkFavorite(product.id)
                        ? "fill-red-500 text-red-500"
                        : "text-[#284333]"
                    }`}
                  />
                </motion.button>

                {/* ZOOM BUTTON */}
                {mainImage && (
                  <motion.button
                    type="button"
                    onClick={() => setIsZoomOpen(true)}
                    whileHover={
                      shouldReduceMotion ? {} : { scale: 1.08 }
                    }
                    whileTap={
                      shouldReduceMotion ? {} : { scale: 0.95 }
                    }
                    className="absolute bottom-4 right-4 bg-[#fffefa] p-3 text-secondary hover:bg-secondary hover:text-white transition"
                    aria-label="Zoom product image"
                  >
                    <FiMaximize2 size={18} />
                  </motion.button>
                )}
              </div>

              {/* THUMBNAILS */}
              {images.length > 0 && (
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 mt-3">
                  {images.map((image, index) => (
                    <motion.button
                      key={image}
                      type="button"
                      onClick={() => setSelectedImage(image)}
                      whileHover={
                        shouldReduceMotion ? {} : { y: -3 }
                      }
                      whileTap={
                        shouldReduceMotion ? {} : { scale: 0.97 }
                      }
                      className={`overflow-hidden border-2 transition ${
                        mainImage === image
                          ? "border-secondary"
                          : "border-transparent hover:border-[#b5b9a9]"
                      }`}
                    >
                      <img
                        src={image}
                        alt={`${product.name} view ${index + 1}`}
                        className="w-full h-24 sm:h-28 lg:h-24 object-cover"
                      />
                    </motion.button>
                  ))}
                </div>
              )}
            </motion.div>

            {/* RIGHT - PRODUCT INFORMATION */}
            <motion.div
              variants={fadeRight}
              initial={shouldReduceMotion ? false : "hidden"}
              animate="visible"
              transition={{ delay: 0.1 }}
              className="flex flex-col"
            >

              {/* CATEGORY */}
              <p className="text-[10px] uppercase tracking-wider text-[#858779] mb-4">
                {category}
                {productType && ` / ${productType}`}
              </p>

              {/* PRODUCT NAME */}
              <h1 className="text-4xl sm:text-5xl lg:text-[52px] leading-[1.05] font-primary text-secondary">
                {product.name}
              </h1>

              {/* RATING */}
              <div className="flex items-center gap-3 mt-5">
                <img
                  src={rating}
                  alt="Five star rating"
                  className="w-16"
                />

                <span className="text-[10px] text-[#858779]">
                  4.9 · 32 reviews
                </span>
              </div>

              {/* PRICE */}
              <div className="flex items-center gap-3 mt-5">
                <p className="text-2xl text-[#284333]">
                  {formatPrice(product.price)}
                </p>

                <span className="text-[10px] text-[#858779]">
                  Taxes included
                </span>
              </div>

              {/* DESCRIPTION */}
              <p className="text-sm text-[#858779] leading-7 mt-5">
                {getProductStory(product)}
              </p>

              <div className="border-t border-[#deded3] my-5" />

              {/* BOTANICAL PALETTE */}
              <div>
                <p className="text-[11px] text-[#526354]">
                  Botanical palette: Eucalyptus / natural tones
                </p>

                <div className="flex items-center gap-3 mt-3">
                  <div className="w-7 h-7 rounded-full border border-[#426653] flex items-center justify-center">
                    <div className="w-5 h-5 rounded-full bg-[#ae7152]" />
                  </div>

                  <p className="text-[10px] text-[#858779]">
                    Naturally dyed · Colors vary with every leaf
                  </p>
                </div>
              </div>

              {/* SIZE */}
              <div className="flex items-center justify-between mt-5">
                <p className="text-[11px] text-[#526354]">
                  Size: 90 × 90 cm
                </p>

                <button
                  type="button"
                  onClick={() => setOpenAccordion("materials")}
                  className="flex items-center gap-1 text-[10px] text-[#858779] hover:text-secondary"
                >
                  Size & styling guide
                  <FiArrowUpRight size={12} />
                </button>
              </div>

              {/* STOCK */}
              <div className="flex items-center gap-2 mt-5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    stock > 0
                      ? "bg-[#426653]"
                      : "bg-red-500"
                  }`}
                />

                <p className="text-[11px] text-[#526354]">
                  {stock > 0
                    ? `In stock · only ${stock} pieces in this batch`
                    : "Currently out of stock"}
                </p>
              </div>

              {/* QUANTITY */}
              <div className="flex items-center gap-2 mt-5">
                <div className="flex items-center border border-[#deded3]">
                  <motion.button
                    type="button"
                    onClick={decreaseQuantity}
                    disabled={quantity <= 1}
                    whileTap={
                      shouldReduceMotion ? {} : { scale: 0.9 }
                    }
                    className="px-3 py-3 text-secondary hover:bg-[#ebe9df] disabled:opacity-40"
                    aria-label="Decrease quantity"
                  >
                    <FiMinus size={13} />
                  </motion.button>

                  <span className="min-w-8 text-center text-xs text-secondary">
                    {quantity}
                  </span>

                  <motion.button
                    type="button"
                    onClick={increaseQuantity}
                    disabled={quantity >= stock}
                    whileTap={
                      shouldReduceMotion ? {} : { scale: 0.9 }
                    }
                    className="px-3 py-3 text-secondary hover:bg-[#ebe9df] disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    <FiPlus size={13} />
                  </motion.button>
                </div>

                <span className="text-[10px] text-[#858779]">
                  Quantity
                </span>
              </div>

              {/* ADD TO CART BUTTON */}
              <motion.button
                type="button"
                onClick={handleAddToCart}
                disabled={stock <= 0}
                whileHover={
                  shouldReduceMotion || stock <= 0
                    ? {}
                    : { scale: 1.02 }
                }
                whileTap={
                  shouldReduceMotion || stock <= 0
                    ? {}
                    : { scale: 0.98 }
                }
                className="w-full flex items-center justify-center gap-3 border border-secondary text-secondary px-4 py-3 mt-3 text-xs hover:bg-[#ebe9df] transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FiShoppingBag size={16} />

                {stock > 0 ? "Add to cart" : "Out of stock"}
              </motion.button>

              {/* ADD TO CART FEEDBACK */}
              <AnimatePresence>
                {cartMessage && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="flex items-center justify-between gap-3 mt-3 p-3 bg-[#e7eee6] text-[#284333]"
                  >
                    <div className="flex items-center gap-2 text-xs">
                      <FiCheck size={15} />
                      <span>{cartMessage}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate("/cart")}
                      className="text-[10px] underline whitespace-nowrap"
                    >
                      View cart
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* RESERVE & ORDER BUTTON */}
              <motion.button
                type="button"
                onClick={handleOrder}
                disabled={stock <= 0}
                whileHover={
                  shouldReduceMotion || stock <= 0
                    ? {}
                    : { scale: 1.02 }
                }
                whileTap={
                  shouldReduceMotion || stock <= 0
                    ? {}
                    : { scale: 0.98 }
                }
                className="w-full flex items-center justify-center gap-3 bg-secondary text-white px-4 py-3 mt-3 text-xs hover:bg-[#365b47] transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {stock > 0
                  ? `Reserve & order · ${formatPrice(
                      Number(product.price) * quantity
                    )}`
                  : "Out of stock"}

                {stock > 0 && (
                  <FiArrowUpRight size={16} />
                )}
              </motion.button>

              {/* RESERVATION NOTE */}
              <p className="text-[10px] text-[#858779] mt-4">
                Your piece is reserved for 24 hours before payment.
              </p>

              <div className="border-t border-[#deded3] my-5" />

              {/* SHIPPING INFORMATION */}
              <div className="space-y-3">
                {[
                  {
                    icon: <FiTruck size={15} className="text-secondary" />,
                    text: "Ships in 2–3 business days · Standard delivery available",
                  },
                  {
                    icon: <FiPackage size={15} className="text-secondary" />,
                    text: "Shipping fee calculated at checkout",
                  },
                  {
                    icon: <FiFeather size={15} className="text-secondary" />,
                    text: "Plastic-free packaging. Ready for gifting.",
                  },
                ].map((item, index) => (
                  <motion.div
                    key={index}
                    initial={
                      shouldReduceMotion
                        ? false
                        : { opacity: 0, x: 15 }
                    }
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.4,
                      delay: 0.3 + index * 0.1,
                    }}
                    className="flex items-center gap-3 text-[#858779]"
                  >
                    {item.icon}
                    <p className="text-[11px]">{item.text}</p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* PRODUCT STORY & ACCORDION */}
      <motion.section
        className="bg-[#ebe6d8] py-16 lg:py-20"
        initial={shouldReduceMotion ? false : "hidden"}
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
      >
        <div className="container mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20">

            {/* PRODUCT STORY */}
            <motion.div variants={fadeLeft}>
              <p className="text-[10px] uppercase tracking-wider text-[#858779] mb-5">
                Your own little piece of nature
              </p>

              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-primary text-secondary leading-tight">
                No two leaves.
                <br />
                No two pieces.
              </h2>

              <div className="text-sm text-[#858779] leading-7 mt-5 space-y-4">
                <p>
                  We gather botanical materials locally, arrange each
                  one by hand, and carefully create every piece with
                  natural textures and earthy tones.
                </p>

                <p>
                  The pigments emerge slowly, revealing organic
                  shapes and warm natural colors.
                </p>

                <p>
                  Each piece may differ slightly from the photographs.
                  That's the beauty of a print made by nature, not a
                  machine.
                </p>
              </div>
            </motion.div>

            {/* ACCORDION */}
            <motion.div
              variants={fadeRight}
              className="border-t border-[#d8d2c3]"
            >
              {accordionItems.map((item) => (
                <div
                  key={item.id}
                  className="border-b border-[#d8d2c3] py-5"
                >
                  <button
                    type="button"
                    onClick={() => toggleAccordion(item.id)}
                    className="w-full flex items-center justify-between text-left"
                  >
                    <span className="text-sm text-[#284333]">
                      {item.title}
                    </span>

                    <motion.span
                      animate={{
                        rotate:
                          openAccordion === item.id ? 180 : 0,
                      }}
                      transition={{ duration: 0.25 }}
                    >
                      {openAccordion === item.id ? (
                        <FiMinus size={15} />
                      ) : (
                        <FiPlus size={15} />
                      )}
                    </motion.span>
                  </button>

                  <AnimatePresence initial={false}>
                    {openAccordion === item.id && (
                      <motion.div
                        initial={
                          shouldReduceMotion
                            ? false
                            : { height: 0, opacity: 0 }
                        }
                        animate={{ height: "auto", opacity: 1 }}
                        exit={
                          shouldReduceMotion
                            ? {}
                            : { height: 0, opacity: 0 }
                        }
                        transition={{
                          duration: 0.3,
                          ease: "easeInOut",
                        }}
                        className="overflow-hidden"
                      >
                        <div className="text-xs text-[#858779] leading-6 mt-4">
                          {item.content}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </motion.div>
          </div>
        </div>
      </motion.section>

      {/* CUSTOMER REVIEW */}
      <motion.section
        className="bg-primary py-16 lg:py-20"
        initial={shouldReduceMotion ? false : "hidden"}
        whileInView="visible"
        viewport={{ once: true, amount: 0.3 }}
      >
        <div className="container mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-10 lg:gap-16 items-center">

            {/* RATING SUMMARY */}
            <motion.div variants={fadeLeft}>
              <h2 className="text-5xl font-primary text-secondary">
                4.9 / 5
              </h2>

              <img
                src={rating}
                alt="Five star rating"
                className="w-20 mt-3"
              />

              <p className="text-[11px] text-[#526354] mt-2">
                32 reviews
              </p>

              <p className="text-[10px] text-[#858779] mt-4">
                Thoughts from our community
              </p>
            </motion.div>

            {/* FEATURED REVIEW */}
            <motion.div variants={fadeRight}>
              <p className="text-[10px] text-[#858779] uppercase tracking-wider mb-4">
                ★★★★★ &nbsp; Verified purchase
              </p>

              <blockquote className="text-2xl sm:text-3xl font-primary leading-snug text-secondary">
                “The leaf impressions are so delicate. I've worn it
                as a scarf, a hair wrap, and even framed it. A
                beautiful little work of art.”
              </blockquote>

              <p className="text-[10px] text-[#858779] mt-5">
                Anna L. · October 12, 2026
              </p>
            </motion.div>
          </div>
        </div>
      </motion.section>

      {/* RELATED PRODUCTS */}
      {relatedProducts.length > 0 && (
        <section className="bg-primary py-16 lg:py-20">
          <div className="container mx-auto px-4 lg:px-8">

            <motion.div
              variants={fadeUp}
              initial={shouldReduceMotion ? false : "hidden"}
              whileInView="visible"
              viewport={{ once: true }}
              className="mb-8"
            >
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-primary text-secondary">
                A few kindred pieces.
              </h2>
            </motion.div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedProducts.map((item, index) => {
                const itemImages = getProductImages(item);
                const itemIsFavorite = checkFavorite(item.id);

                return (
                  <motion.div
                    key={item.id}
                    initial={
                      shouldReduceMotion
                        ? false
                        : { opacity: 0, y: 25 }
                    }
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.55,
                      delay: shouldReduceMotion
                        ? 0
                        : index * 0.12,
                    }}
                    className="group"
                  >
                    {/* PRODUCT IMAGE */}
                    <div className="relative overflow-hidden bg-[#ebe7dc]">
                      <Link to={`/products/${item.id}`}>
                        {itemImages[0] ? (
                          <motion.img
                            src={itemImages[0]}
                            alt={item.name}
                            whileHover={
                              shouldReduceMotion
                                ? {}
                                : { scale: 1.05 }
                            }
                            transition={{ duration: 0.6 }}
                            className="w-full h-75 sm:h-87.5 object-cover"
                          />
                        ) : (
                          <div className="w-full h-75 sm:h-87.5 flex items-center justify-center">
                            <p className="text-xs text-[#858779]">
                              No image available
                            </p>
                          </div>
                        )}
                      </Link>

                      {/* RELATED PRODUCT WISHLIST BUTTON */}
                      <motion.button
                        type="button"
                        onClick={() => handleToggleWishlist(item.id)}
                        whileHover={
                          shouldReduceMotion ? {} : { scale: 1.1 }
                        }
                        whileTap={
                          shouldReduceMotion ? {} : { scale: 0.9 }
                        }
                        className="absolute top-3 right-3 z-10 bg-[#fffefa] w-10 h-10 rounded-full shadow-md flex items-center justify-center hover:bg-[#f5f1e8] transition"
                        aria-label={
                          itemIsFavorite
                            ? `Remove ${item.name} from wishlist`
                            : `Add ${item.name} to wishlist`
                        }
                        title={
                          itemIsFavorite
                            ? "Remove from wishlist"
                            : "Add to wishlist"
                        }
                      >
                        <FiHeart
                          size={18}
                          className={`transition-colors duration-300 ${
                            itemIsFavorite
                              ? "fill-red-500 text-red-500"
                              : "text-[#284333]"
                          }`}
                        />
                      </motion.button>
                    </div>

                    {/* PRODUCT DETAILS */}
                    <Link
                      to={`/products/${item.id}`}
                      className="block"
                    >
                      <div className="flex items-center justify-between gap-3 mt-4">
                        <h3 className="font-primary text-lg text-secondary group-hover:underline">
                          {item.name}
                        </h3>

                        <p className="text-xs text-[#284333] whitespace-nowrap">
                          {formatPrice(item.price)}
                        </p>
                      </div>

                      <p className="text-[10px] text-[#858779] mt-2 capitalize">
                        {materialLabels[item.material] ||
                          item.material ||
                          "Natural material"}
                        {" · "}
                        {categoryLabels[item.category] ||
                          item.category}
                      </p>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* IMAGE ZOOM / LIGHTBOX */}
      <AnimatePresence>
        {isZoomOpen && mainImage && (
          <motion.div
            className="fixed inset-0 z-[100] bg-black/90 flex items-center justify-center p-5 sm:p-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setIsZoomOpen(false)}
          >
            {/* CLOSE BUTTON */}
            <motion.button
              type="button"
              onClick={() => setIsZoomOpen(false)}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute top-5 right-6 text-white text-4xl hover:text-gray-300"
              aria-label="Close image preview"
            >
              &times;
            </motion.button>

            {/* ZOOM IMAGE */}
            <motion.img
              src={mainImage}
              alt={product.name}
              initial={
                shouldReduceMotion
                  ? false
                  : { opacity: 0, scale: 0.9 }
              }
              animate={{ opacity: 1, scale: 1 }}
              exit={
                shouldReduceMotion
                  ? {}
                  : { opacity: 0, scale: 0.95 }
              }
              transition={{ duration: 0.3 }}
              className="max-w-full max-h-[85vh] object-contain"
              onClick={(event) => event.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </>
  );
}
