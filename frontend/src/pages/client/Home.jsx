
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowRight,
  FiArrowUpRight,
  FiSun,
  FiPackage,
  FiHeart,
} from "react-icons/fi";
import { motion, useReducedMotion } from "motion/react";

import Topbar from "../../components/client/Topbar";
import Navbar from "../../components/client/Navbar";
import Footer from "../../components/client/Footer";

import heroImage from "../../assets/hero/arkaz-hero-bg.png";

const API_URL = "http://localhost:5001/api";

const formatPrice = (price) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(price || 0));

const getProductImage = (product) => {
  let gallery = product?.image_gallery;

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

  return product?.image_url || "";
};

// Reusable reveal animation
function Reveal({
  children,
  className = "",
  delay = 0,
  direction = "up",
}) {
  const shouldReduceMotion = useReducedMotion();

  const directions = {
    up: { y: 35, x: 0 },
    down: { y: -35, x: 0 },
    left: { x: -35, y: 0 },
    right: { x: 35, y: 0 },
  };

  return (
    <motion.div
      className={className}
      initial={
        shouldReduceMotion
          ? false
          : {
              opacity: 0,
              ...directions[direction],
            }
      }
      whileInView={
        shouldReduceMotion
          ? {}
          : {
              opacity: 1,
              x: 0,
              y: 0,
            }
      }
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: 0.7,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  );
}

function ProductCard({ product, index }) {
  const shouldReduceMotion = useReducedMotion();
  const image = getProductImage(product);

  return (
    <motion.article
      initial={
        shouldReduceMotion
          ? false
          : {
              opacity: 0,
              y: 25,
            }
      }
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: 0.55,
        delay: shouldReduceMotion ? 0 : index * 0.08,
      }}
      className="group"
    >
      <Link
        to={`/products/${product.id}`}
        className="block"
      >
        <div className="relative overflow-hidden rounded-2xl bg-[#ebe7dc]">
          {image ? (
            <motion.img
              src={image}
              alt={product.name}
              loading="lazy"
              className="aspect-[4/5] w-full object-cover"
              whileHover={
                shouldReduceMotion ? {} : { scale: 1.05 }
              }
              transition={{ duration: 0.7, ease: "easeOut" }}
            />
          ) : (
            <div className="aspect-[4/5] flex items-center justify-center text-sm text-gray-500">
              No image available
            </div>
          )}

          <div className="absolute bottom-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-secondary shadow-sm transition-all duration-300 group-hover:bg-secondary group-hover:text-white">
            <FiArrowUpRight size={19} />
          </div>
        </div>

        <div className="mt-4 flex items-start justify-between gap-3">
          <div>
            <h3 className="font-medium text-secondary transition-colors duration-300 group-hover:text-[#75816a]">
              {product.name}
            </h3>

            <p className="mt-1 text-sm text-[#858779]">
              {product.material
                ? product.material.replaceAll("-", " ")
                : "Handcrafted ecoprint"}
            </p>
          </div>

          <p className="shrink-0 text-sm font-medium text-secondary">
            {formatPrice(product.price)}
          </p>
        </div>
      </Link>
    </motion.article>
  );
}

export default function Home() {
  const shouldReduceMotion = useReducedMotion();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");

  // Fetch products from database
  useEffect(() => {
    const controller = new AbortController();

    const fetchProducts = async () => {
      try {
        const response = await fetch(`${API_URL}/products`, {
          signal: controller.signal,
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Unable to load products.",
          );
        }

        setProducts(
          Array.isArray(result.products) ? result.products : [],
        );
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Home products error:", error);
          setFetchError(error.message);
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

  const featuredProducts = useMemo(
    () => products.slice(0, 4),
    [products],
  );

  const categories = useMemo(() => {
    const categoryList = [
      {
        id: "wear",
        title: "Wear",
        description: "Botanical prints for everyday expression.",
      },
      {
        id: "home",
        title: "Home",
        description: "Natural details for thoughtful living.",
      },
      {
        id: "gift",
        title: "Gift",
        description: "Meaningful pieces to give and cherish.",
      },
    ];

    return categoryList.map((category) => {
      const categoryProduct = products.find(
        (product) => product.category === category.id,
      );

      return {
        ...category,
        image: categoryProduct
          ? getProductImage(categoryProduct)
          : "",
      };
    });
  }, [products]);

  return (
    <>
      <Topbar />
      <Navbar />

      <main className="overflow-hidden bg-primary">

        {/* ==========================================
            HERO SECTION
        ========================================== */}
        <section className="relative min-h-[650px] lg:min-h-[760px] flex items-center bg-[#e9e6da]">
          <div className="absolute inset-0">
            <img
              src={heroImage}
              alt="Arkaz Studio botanical collection"
              className="h-full w-full object-cover"
            />

            <div className="absolute inset-0 bg-gradient-to-r from-[#172b20]/75 via-[#172b20]/35 to-transparent" />
          </div>

          <div className="container relative z-10 mx-auto px-5 py-24 lg:px-8">
            <motion.div
              className="max-w-2xl text-white"
              initial={
                shouldReduceMotion
                  ? false
                  : { opacity: 0, y: 35 }
              }
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 1,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <p className="mb-6 flex items-center gap-3 text-xs uppercase tracking-[0.3em] text-white/80">
                <span className="h-px w-10 bg-white/70" />
                Arkaz Studio · Botanical Living
              </p>

              <h1 className="font-primary text-5xl leading-[1.12] md:text-6xl lg:text-7xl">
                Nature's imprint
                <br />
                in every piece.
              </h1>

              <p className="mt-7 max-w-lg text-sm leading-7 text-white/85 md:text-base">
                Discover thoughtfully handcrafted botanical
                pieces, where the beauty of nature becomes part
                of your everyday life.
              </p>

              <div className="mt-10 flex flex-wrap items-center gap-4">
                <Link
                  to="/products"
                  className="inline-flex items-center gap-3 rounded-full bg-white px-7 py-4 text-sm font-medium text-secondary transition-all duration-300 hover:bg-[#dfe3d5] hover:gap-5"
                >
                  Shop Collection
                  <FiArrowRight size={17} />
                </Link>

                <Link
                  to="/process"
                  className="inline-flex items-center gap-2 border-b border-white/70 pb-2 text-sm text-white transition-all duration-300 hover:border-white"
                >
                  Discover Our Process
                  <FiArrowUpRight size={16} />
                </Link>
              </div>
            </motion.div>
          </div>

          <div className="absolute bottom-8 right-8 z-10 hidden text-xs tracking-[0.2em] text-white/70 md:block">
            HANDMADE WITH NATURE
          </div>
        </section>

        {/* ==========================================
            BRAND BENEFITS
        ========================================== */}
        <section className="border-b border-[#deded3] bg-primary">
          <div className="container mx-auto grid grid-cols-1 gap-7 px-5 py-9 sm:grid-cols-3 lg:px-8">
            <Reveal>
              <div className="flex items-center justify-center gap-3 sm:justify-start">
                <FiSun size={22} className="text-[#71816b]" />
                <div>
                  <p className="text-sm font-medium text-secondary">
                    Inspired by Nature
                  </p>
                  <p className="mt-1 text-xs text-[#858779]">
                    Natural botanical patterns
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.1}>
              <div className="flex items-center justify-center gap-3 sm:justify-center">
                <FiHeart size={22} className="text-[#71816b]" />
                <div>
                  <p className="text-sm font-medium text-secondary">
                    Made with Care
                  </p>
                  <p className="mt-1 text-xs text-[#858779]">
                    Thoughtful handmade details
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal delay={0.2}>
              <div className="flex items-center justify-center gap-3 sm:justify-end">
                <FiPackage size={22} className="text-[#71816b]" />
                <div>
                  <p className="text-sm font-medium text-secondary">
                    One of a Kind
                  </p>
                  <p className="mt-1 text-xs text-[#858779]">
                    Every print tells a story
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ==========================================
            SHOP BY CATEGORY
        ========================================== */}
        <section className="bg-support py-20 md:py-28">
          <div className="container mx-auto px-5 lg:px-8">
            <Reveal className="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <p className="mb-4 text-xs uppercase tracking-[0.25em] text-[#858779]">
                  Explore our collection
                </p>

                <h2 className="font-primary text-4xl text-secondary md:text-5xl">
                  Find your nature.
                </h2>
              </div>

              <Link
                to="/products"
                className="inline-flex items-center gap-2 text-sm font-medium text-secondary transition-all hover:gap-4"
              >
                View all collections
                <FiArrowRight size={17} />
              </Link>
            </Reveal>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((category, index) => (
                <Reveal key={category.id} delay={index * 0.1}>
                  <Link
                    to="/products"
                    className="group block"
                  >
                    <div className="relative overflow-hidden rounded-2xl bg-[#e4e0d5]">
                      {category.image ? (
                        <motion.img
                          src={category.image}
                          alt={category.title}
                          loading="lazy"
                          className="aspect-[4/5] w-full object-cover"
                          whileHover={
                            shouldReduceMotion
                              ? {}
                              : { scale: 1.05 }
                          }
                          transition={{ duration: 0.7 }}
                        />
                      ) : (
                        <div className="aspect-[4/5] w-full bg-gradient-to-br from-[#d9ddcf] to-[#b7c1aa]" />
                      )}

                      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />

                      <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between p-6 text-white">
                        <div>
                          <h3 className="font-primary text-3xl">
                            {category.title}
                          </h3>

                          <p className="mt-2 max-w-[230px] text-xs leading-5 text-white/85">
                            {category.description}
                          </p>
                        </div>

                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/70 transition-all duration-300 group-hover:bg-white group-hover:text-secondary">
                          <FiArrowUpRight size={18} />
                        </span>
                      </div>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ==========================================
            FEATURED PRODUCTS
        ========================================== */}
        <section className="bg-primary py-20 md:py-28">
          <div className="container mx-auto px-5 lg:px-8">
            <Reveal className="mb-12 flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <p className="mb-4 text-xs uppercase tracking-[0.25em] text-[#858779]">
                  Curated for you
                </p>

                <h2 className="font-primary text-4xl text-secondary md:text-5xl">
                  Pieces to fall for.
                </h2>

                <p className="mt-4 max-w-lg text-sm leading-7 text-[#858779]">
                  Explore our collection of botanical pieces,
                  thoughtfully made to bring nature closer to you.
                </p>
              </div>

              <Link
                to="/products"
                className="inline-flex items-center gap-2 text-sm font-medium text-secondary transition-all hover:gap-4"
              >
                Shop all products
                <FiArrowRight size={17} />
              </Link>
            </Reveal>

            {loading ? (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
                {[1, 2, 3, 4].map((item) => (
                  <div key={item} className="animate-pulse">
                    <div className="aspect-[4/5] rounded-2xl bg-[#ebe7dc]" />
                    <div className="mt-4 h-4 w-3/4 rounded bg-[#ebe7dc]" />
                    <div className="mt-3 h-3 w-1/2 rounded bg-[#ebe7dc]" />
                  </div>
                ))}
              </div>
            ) : fetchError ? (
              <div className="py-16 text-center">
                <p className="text-sm text-[#858779]">
                  Products are currently unavailable.
                </p>

                <Link
                  to="/products"
                  className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-secondary underline"
                >
                  Visit our shop
                  <FiArrowRight size={16} />
                </Link>
              </div>
            ) : featuredProducts.length > 0 ? (
              <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-6">
                {featuredProducts.map((product, index) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    index={index}
                  />
                ))}
              </div>
            ) : (
              <div className="py-16 text-center">
                <p className="text-sm text-[#858779]">
                  Our collection is being prepared.
                </p>
              </div>
            )}

            <Reveal className="mt-12 text-center">
              <Link
                to="/products"
                className="inline-flex items-center gap-3 rounded-full border border-secondary px-8 py-4 text-sm font-medium text-secondary transition-all duration-300 hover:bg-secondary hover:text-white"
              >
                Explore All Products
                <FiArrowRight size={17} />
              </Link>
            </Reveal>
          </div>
        </section>

        {/* ==========================================
            BRAND STORY / PHILOSOPHY
        ========================================== */}
        <section className="bg-[#e9e7dc] py-20 md:py-28">
          <div className="container mx-auto grid grid-cols-1 items-center gap-12 px-5 lg:grid-cols-2 lg:gap-20 lg:px-8">
            <Reveal direction="left">
              <div className="relative">
                <img
                  src={heroImage}
                  alt="The natural inspiration behind Arkaz Studio"
                  loading="lazy"
                  className="aspect-[5/4] w-full rounded-2xl object-cover"
                />

                <div className="absolute -bottom-5 -right-3 hidden rounded-2xl bg-primary p-6 shadow-lg md:block lg:-right-6">
                  <FiSun
                    size={30}
                    className="text-[#71816b]"
                  />
                  <p className="mt-3 font-primary text-xl text-secondary">
                    Inspired by nature.
                  </p>
                </div>
              </div>
            </Reveal>

            <Reveal direction="right">
              <div className="lg:pl-5">
                <p className="mb-5 text-xs uppercase tracking-[0.25em] text-[#858779]">
                  The Arkaz philosophy
                </p>

                <h2 className="font-primary text-4xl leading-tight text-secondary md:text-5xl">
                  A little piece of nature, made to be yours.
                </h2>

                <p className="mt-7 text-sm leading-8 text-[#77796e]">
                  At Arkaz Studio, we find beauty in the details
                  that nature leaves behind. Leaves, flowers, and
                  the quiet character of botanical forms inspire
                  pieces that feel personal and timeless.
                </p>

                <p className="mt-4 text-sm leading-8 text-[#77796e]">
                  We believe that handmade objects should carry
                  more than beauty. They should tell a story,
                  celebrate individuality, and bring a little
                  more meaning to everyday moments.
                </p>

                <Link
                  to="/story"
                  className="mt-9 inline-flex items-center gap-3 border-b border-secondary pb-2 text-sm font-medium text-secondary transition-all hover:gap-5"
                >
                  Discover Our Story
                  <FiArrowRight size={17} />
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ==========================================
            CRAFT / PROCESS
        ========================================== */}
        <section className="bg-primary py-20 md:py-28">
          <div className="container mx-auto px-5 lg:px-8">
            <Reveal className="mx-auto mb-14 max-w-2xl text-center">
              <p className="mb-4 text-xs uppercase tracking-[0.25em] text-[#858779]">
                Behind every print
              </p>

              <h2 className="font-primary text-4xl text-secondary md:text-5xl">
                Made slowly. Made with meaning.
              </h2>

              <p className="mt-5 text-sm leading-7 text-[#858779]">
                Every botanical impression is a collaboration
                between nature, material, and the hands that
                bring them together.
              </p>
            </Reveal>

            <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
              {[
                {
                  number: "01",
                  title: "Gather",
                  description:
                    "Finding inspiration in leaves, flowers, and the natural world around us.",
                },
                {
                  number: "02",
                  title: "Create",
                  description:
                    "Carefully arranging botanical elements to create distinctive natural impressions.",
                },
                {
                  number: "03",
                  title: "Cherish",
                  description:
                    "Turning each unique impression into a piece to enjoy in everyday life.",
                },
              ].map((step, index) => (
                <Reveal key={step.number} delay={index * 0.12}>
                  <div className="border-t border-[#deded3] pt-6">
                    <p className="font-primary text-3xl text-[#a1a58f]">
                      {step.number}
                    </p>

                    <h3 className="mt-5 font-primary text-2xl text-secondary">
                      {step.title}
                    </h3>

                    <p className="mt-4 max-w-sm text-sm leading-7 text-[#858779]">
                      {step.description}
                    </p>
                  </div>
                </Reveal>
              ))}
            </div>

            <Reveal className="mt-12 text-center">
              <Link
                to="/process"
                className="inline-flex items-center gap-3 rounded-full bg-secondary px-8 py-4 text-sm font-medium text-white transition-all hover:bg-[#426653]"
              >
                Explore Our Process
                <FiArrowRight size={17} />
              </Link>
            </Reveal>
          </div>
        </section>

        {/* ==========================================
            JOURNAL
        ========================================== */}
        <section className="bg-support py-20 md:py-28">
          <div className="container mx-auto px-5 lg:px-8">
            <Reveal className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <p className="mb-4 text-xs uppercase tracking-[0.25em] text-[#858779]">
                  Notes from nature
                </p>

                <h2 className="font-primary text-4xl text-secondary md:text-5xl">
                  The journal.
                </h2>

                <p className="mt-4 max-w-lg text-sm leading-7 text-[#858779]">
                  Stories, inspirations, and little discoveries
                  from the world of botanical living.
                </p>
              </div>

              <Link
                to="/journal"
                className="inline-flex items-center gap-2 text-sm font-medium text-secondary transition-all hover:gap-4"
              >
                Visit the journal
                <FiArrowRight size={17} />
              </Link>
            </Reveal>

            <Reveal className="mt-10">
              <Link
                to="/journal"
                className="group relative block overflow-hidden rounded-2xl bg-[#d9ddcf]"
              >
                <img
                  src={heroImage}
                  alt="Discover the Arkaz Studio journal"
                  loading="lazy"
                  className="h-[300px] w-full object-cover transition-transform duration-700 group-hover:scale-105 md:h-[420px]"
                />

                <div className="absolute inset-0 bg-gradient-to-r from-[#172b20]/70 to-transparent" />

                <div className="absolute inset-y-0 left-0 flex max-w-xl flex-col justify-center p-7 text-white md:p-14">
                  <p className="text-xs uppercase tracking-[0.25em] text-white/75">
                    Discover more
                  </p>

                  <h3 className="mt-5 font-primary text-3xl leading-tight md:text-5xl">
                    A closer look at the beauty of nature.
                  </h3>

                  <span className="mt-7 inline-flex items-center gap-3 text-sm">
                    Read our stories
                    <FiArrowRight
                      size={17}
                      className="transition-transform group-hover:translate-x-2"
                    />
                  </span>
                </div>
              </Link>
            </Reveal>
          </div>
        </section>

        {/* ==========================================
            FINAL SHOP CTA
        ========================================== */}
        <section className="bg-secondary px-5 py-20 text-center md:py-24">
          <Reveal>
            <p className="mb-5 text-xs uppercase tracking-[0.3em] text-white/60">
              Find something meaningful
            </p>

            <h2 className="mx-auto max-w-3xl font-primary text-4xl leading-tight text-white md:text-5xl lg:text-6xl">
              Bring the beauty of nature into your everyday.
            </h2>

            <p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-white/70">
              Explore our botanical collection and find a piece
              that feels uniquely yours.
            </p>

            <Link
              to="/products"
              className="mt-9 inline-flex items-center gap-3 rounded-full bg-white px-8 py-4 text-sm font-medium text-secondary transition-all duration-300 hover:bg-[#e1e5d9] hover:gap-5"
            >
              Shop the Collection
              <FiArrowRight size={17} />
            </Link>
          </Reveal>
        </section>

      </main>

      <Footer />
    </>
  );
}
