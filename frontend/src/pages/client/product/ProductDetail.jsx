import Navbar from "../../../components/client/Navbar";
import Footer from "../../../components/client/Footer";
import Topbar from "../../../components/client/Topbar";

import products from "../../../data/products";
import rating from "../../../assets/icons/rating.svg";

import { Link, useNavigate, useParams } from "react-router-dom";

import { useState } from "react";

import {
  FiArrowUpRight,
  FiMaximize2,
  FiMinus,
  FiPlus,
  FiTruck,
  FiPackage,
  FiFeather,
} from "react-icons/fi";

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

// PRODUCT DESCRIPTION
const getProductStory = (product) => {
  if (product.description) {
    return product.description;
  }

  return "Thoughtfully made botanical pieces, crafted by hand using natural materials and leaves gathered from nature.";
};

// FORMAT PRICE
const formatPrice = (price) => {
  return `$${Number(price || 0).toLocaleString("en-US")}`;
};

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const product = products.find((item) => item.id === Number(id));

  const [selectedImage, setSelectedImage] = useState({
    productId: null,
    image: null,
  });
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);

  const [openAccordion, setOpenAccordion] = useState("materials");

  // PRODUCT IMAGES
  const images = product
    ? [
        ...new Set(
          [product.image, product.image2, product.image3].filter(Boolean),
        ),
      ]
    : [];

  const mainImage =
    selectedImage.productId === product.id
      ? selectedImage.image
      : product.image;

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

          <p className="text-gray-500 mt-3">
            Sorry, this product is currently unavailable.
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

  // PRODUCT INFORMATION
  const category = categoryLabels[product.category] || product.category;
  const material = materialLabels[product.material] || product.material;
  const productType = product.productType
    ? product.productType.replaceAll("-", " ")
    : "";

  // QUANTITY
  const decreaseQuantity = () => {
    setQuantity((prev) => Math.max(1, prev - 1));
  };

  const increaseQuantity = () => {
    setQuantity((prev) => Math.min(product.stock, prev + 1));
  };

  // ORDER
  const handleOrder = () => {
    if (product.stock <= 0) return;

    navigate("/checkout", {
      state: {
        product: product,
        quantity: quantity,
      },
    });
  };

  // RELATED PRODUCTS
  const relatedProducts = products
    .filter((item) => item.id !== Number(id))
    .slice(0, 3);

  // ACCORDION
  const toggleAccordion = (section) => {
    setOpenAccordion((prev) => (prev === section ? null : section));
  };

  const accordionItems = [
    {
      id: "materials",
      title: "Materials & dimensions",
      content: (
        <p>
          100% {material || "natural material"}. Botanical contact print with
          carefully selected natural leaves. Naturally dyed and hand-finished
          with care.
        </p>
      ),
    },
    {
      id: "care",
      title: "Care for your piece",
      content: (
        <p>
          Gently hand wash cold with pH-neutral soap. Dry in the shade. Avoid
          bleach and prolonged direct sunlight to preserve the natural colors.
        </p>
      ),
    },
    {
      id: "shipping",
      title: "Shipping & returns",
      content: (
        <p>
          Ships in 2–3 business days. Delivery usually takes 3–5 business days.
          Unused pieces may be returned within 14 days, subject to store policy.
        </p>
      ),
    },
  ];

  return (
    <>
      <Topbar />
      <Navbar />

      {/* ========================================
          PRODUCT DETAIL
      ======================================== */}
      <section className="bg-primary pt-8 pb-14">
        <div className="container mx-auto px-4 lg:px-8">
          {/* BREADCRUMB */}
          <div className="text-[11px] text-[#858779] mb-7 flex flex-wrap items-center gap-2">
            <Link to="/" className="hover:text-secondary">
              Home
            </Link>

            <span>/</span>

            <Link to="/products" className="hover:text-secondary">
              Shop
            </Link>

            <span>/</span>

            <span>{product.name}</span>
          </div>

          {/* MAIN PRODUCT GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10">
            {/* ========================================
                LEFT - PRODUCT GALLERY
            ======================================== */}
            <div>
              {/* MAIN IMAGE */}
              <div className="relative bg-[#ebe7dc] overflow-hidden">
                <img
                  src={mainImage}
                  alt={product.name}
                  onClick={() => setIsZoomOpen(true)}
                  className="w-full h-87.5 sm:h-120 lg:h-135 object-cover cursor-zoom-in"
                />

                {/* ONE OF A KIND LABEL */}
                <div className="absolute top-4 left-4 bg-[#fffefa] px-4 py-2">
                  <span className="text-[10px] uppercase tracking-wider text-[#526354]">
                    One of a kind
                  </span>
                </div>

                {/* ZOOM BUTTON */}
                <button
                  type="button"
                  onClick={() => setIsZoomOpen(true)}
                  className="absolute bottom-4 right-4 bg-[#fffefa] p-3 text-secondary hover:bg-secondary hover:text-white transition"
                  aria-label="Zoom product image"
                >
                  <FiMaximize2 size={18} />
                </button>
              </div>

              {/* THUMBNAILS */}
              <div className="grid grid-cols-3 gap-3 mt-3">
                {images.map((image, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() =>
                      setSelectedImage({
                        productId: product.id,
                        image: image,
                      })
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
                  </button>
                ))}
              </div>
            </div>

            {/* ========================================
                RIGHT - PRODUCT INFORMATION
            ======================================== */}
            <div className="flex flex-col">
              {/* CATEGORY */}
              <p className="text-[10px] uppercase tracking-wider text-[#858779] mb-4">
                {category} / {productType}
              </p>

              {/* PRODUCT NAME */}
              <h1 className="text-4xl sm:text-5xl lg:text-[52px] leading-[1.05] font-primary text-secondary">
                {product.name}
              </h1>

              {/* RATING */}
              <div className="flex items-center gap-3 mt-5">
                <img src={rating} alt="Five star rating" className="w-16" />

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
                <p className="text-[11px] text-[#526354]">Size: 90 × 90 cm</p>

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
                    product.stock > 0 ? "bg-[#426653]" : "bg-red-500"
                  }`}
                />

                <p className="text-[11px] text-[#526354]">
                  {product.stock > 0
                    ? `In stock · only ${product.stock} pieces in this batch`
                    : "Currently out of stock"}
                </p>
              </div>

              {/* QUANTITY AND ORDER */}
              <div className="grid grid-cols-[auto_1fr] gap-2 mt-5">
                {/* QUANTITY */}
                <div className="flex items-center border border-[#deded3]">
                  <button
                    type="button"
                    onClick={decreaseQuantity}
                    disabled={quantity <= 1}
                    className="px-3 py-3 text-secondary hover:bg-[#ebe9df] disabled:opacity-40"
                    aria-label="Decrease quantity"
                  >
                    <FiMinus size={13} />
                  </button>

                  <span className="min-w-8 text-center text-xs text-secondary">
                    {quantity}
                  </span>

                  <button
                    type="button"
                    onClick={increaseQuantity}
                    disabled={quantity >= product.stock}
                    className="px-3 py-3 text-secondary hover:bg-[#ebe9df] disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    <FiPlus size={13} />
                  </button>
                </div>

                {/* ORDER BUTTON */}
                <button
                  type="button"
                  onClick={handleOrder}
                  disabled={product.stock <= 0}
                  className="flex items-center justify-center gap-3 bg-secondary text-white px-4 py-3 text-xs hover:bg-[#365b47] transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {product.stock > 0
                    ? `Reserve & order · ${formatPrice(product.price * quantity)}`
                    : "Out of stock"}

                  {product.stock > 0 && <FiArrowUpRight size={16} />}
                </button>
              </div>

              {/* RESERVATION NOTE */}
              <p className="text-[10px] text-[#858779] mt-4">
                Your piece is reserved for 24 hours before payment.
              </p>

              <div className="border-t border-[#deded3] my-5" />

              {/* SHIPPING INFORMATION */}
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-[#858779]">
                  <FiTruck size={15} className="text-secondary" />
                  <p className="text-[11px]">
                    Ships in 2–3 business days · $6 standard delivery
                  </p>
                </div>

                <div className="flex items-center gap-3 text-[#858779]">
                  <FiPackage size={15} className="text-secondary" />
                  <p className="text-[11px]">Free shipping on orders $120+</p>
                </div>

                <div className="flex items-center gap-3 text-[#858779]">
                  <FiFeather size={15} className="text-secondary" />
                  <p className="text-[11px]">
                    Plastic-free packaging. Ready for gifting.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================
          PRODUCT STORY & ACCORDION
      ======================================== */}
      <section className="bg-[#ebe6d8] py-16 lg:py-20">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20">
            {/* PRODUCT STORY */}
            <div>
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
                  We gather botanical materials locally, arrange each one by
                  hand, and carefully create every piece with natural textures
                  and earthy tones.
                </p>

                <p>
                  The pigments emerge slowly, revealing organic shapes and warm
                  natural colors.
                </p>

                <p>
                  Each piece may differ slightly from the photographs. That's
                  the beauty of a print made by nature, not a machine.
                </p>
              </div>
            </div>

            {/* ACCORDION */}
            <div className="border-t border-[#d8d2c3]">
              {accordionItems.map((item) => (
                <div key={item.id} className="border-b border-[#d8d2c3] py-5">
                  <button
                    type="button"
                    onClick={() => toggleAccordion(item.id)}
                    className="w-full flex items-center justify-between text-left"
                  >
                    <span className="text-sm text-[#284333]">{item.title}</span>

                    {openAccordion === item.id ? (
                      <FiMinus size={15} />
                    ) : (
                      <FiPlus size={15} />
                    )}
                  </button>

                  {openAccordion === item.id && (
                    <div className="text-xs text-[#858779] leading-6 mt-4">
                      {item.content}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ========================================
          CUSTOMER REVIEW
      ======================================== */}
      <section className="bg-primary py-16 lg:py-20">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-10 lg:gap-16 items-center">
            {/* RATING SUMMARY */}
            <div>
              <h2 className="text-5xl font-primary text-secondary">4.9 / 5</h2>

              <img src={rating} alt="Five star rating" className="w-20 mt-3" />

              <p className="text-[11px] text-[#526354] mt-2">32 reviews</p>

              <p className="text-[10px] text-[#858779] mt-4">
                Thoughts from our community
              </p>
            </div>

            {/* FEATURED REVIEW */}
            <div>
              <p className="text-[10px] text-[#858779] uppercase tracking-wider mb-4">
                ★★★★★ &nbsp; Verified purchase
              </p>

              <blockquote className="text-2xl sm:text-3xl font-primary leading-snug text-secondary">
                “The leaf impressions are so delicate. I've worn it as a scarf,
                a hair wrap, and even framed it. A beautiful little work of
                art.”
              </blockquote>

              <p className="text-[10px] text-[#858779] mt-5">
                Anna L. · October 12, 2026
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================
          RELATED PRODUCTS
      ======================================== */}
      <section className="bg-primary py-16 lg:py-20">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="mb-8">
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-primary text-secondary">
              A few kindred pieces.
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedProducts.map((item) => (
              <a href={`/products/${item.id}`} key={item.id} className="group">
                {/* PRODUCT IMAGE */}
                <div className="relative overflow-hidden bg-[#ebe7dc]">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-full h-75 sm:h-87.5 object-cover group-hover:scale-105 transition duration-500"
                  />

                  <div className="absolute top-3 right-3 bg-[#fffefa] w-8 h-8 rounded-full flex items-center justify-center text-secondary">
                    <span className="text-base">♡</span>
                  </div>
                </div>

                {/* PRODUCT DETAILS */}
                <div className="flex items-center justify-between gap-3 mt-4">
                  <h3 className="font-primary text-lg text-secondary group-hover:underline">
                    {item.name}
                  </h3>

                  <p className="text-xs text-[#284333] whitespace-nowrap">
                    {formatPrice(item.price)}
                  </p>
                </div>

                <p className="text-[10px] text-[#858779] mt-2 capitalize">
                  {materialLabels[item.material] || item.material}
                  {" · "}
                  {categoryLabels[item.category] || item.category}
                </p>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ========================================
          IMAGE ZOOM / LIGHTBOX
      ======================================== */}
      {isZoomOpen && (
        <div
          className="fixed inset-0 z-100 bg-black/90 flex items-center justify-center p-5 sm:p-10"
          onClick={() => setIsZoomOpen(false)}
        >
          {/* CLOSE BUTTON */}
          <button
            type="button"
            onClick={() => setIsZoomOpen(false)}
            className="absolute top-5 right-6 text-white text-4xl hover:text-gray-300"
            aria-label="Close image preview"
          >
            &times;
          </button>

          {/* ZOOM IMAGE */}
          <img
            src={mainImage}
            alt={product.name}
            className="max-w-full max-h-[85vh] object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      <Footer />
    </>
  );
}
