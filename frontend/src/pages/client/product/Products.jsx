import Topbar from "../../../components/client/Topbar";
import Navbar from "../../../components/client/Navbar";
import Footer from "../../../components/client/Footer";

import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";

import ProductSort from "./ProductSort";
import ProductTabs from "./ProductTabs";
import ProductFilter from "./ProductFilter";

import products from "../../../data/products";

export default function Products() {
  const shouldReduceMotion = useReducedMotion();

  // MAIN TAB
  const [activeTab, setActiveTab] = useState("all");

  // SORTING
  const [sortOption, setSortOption] = useState("default");

  // PRODUCT FILTER
  const [selectedProducts, setSelectedProducts] = useState([]);

  // MATERIAL FILTER
  const [selectedMaterials, setSelectedMaterials] = useState([]);

  // PRICE FILTER
  const [priceRange, setPriceRange] = useState({
    min: 0,
    max: 100,
  });

  // FILTER PRODUCTS
  const filteredProducts = products.filter((product) => {
    const matchTab =
      activeTab === "all" || product.category === activeTab;

    const matchProduct =
      selectedProducts.length === 0 ||
      selectedProducts.includes(product.productType);

    const matchMaterial =
      selectedMaterials.length === 0 ||
      selectedMaterials.includes(product.material);

    const matchPrice =
      product.price >= priceRange.min &&
      product.price <= priceRange.max;

    return (
      matchTab &&
      matchProduct &&
      matchMaterial &&
      matchPrice
    );
  });

  // SORT PRODUCTS
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    switch (sortOption) {
      case "a-z":
        return a.name.localeCompare(b.name);

      case "z-a":
        return b.name.localeCompare(a.name);

      case "price-high-low":
        return b.price - a.price;

      case "price-low-high":
        return a.price - b.price;

      default:
        return 0;
    }
  });

  return (
    <>
      <Topbar />
      <Navbar />

      {/* HERO SECTION */}
      <section className="bg-support" label="products">
        <div className="container mx-auto px-4 lg:px-8">

          <div className="flex flex-col lg:flex-row items-center justify-between gap-10 py-10">

            {/* HERO CONTENT */}
            <motion.div
              className="flex flex-col gap-3 w-full lg:w-1/2"
              initial={
                shouldReduceMotion
                  ? false
                  : { opacity: 0, x: -35 }
              }
              animate={
                shouldReduceMotion
                  ? {}
                  : { opacity: 1, x: 0 }
              }
              transition={{
                duration: 0.8,
                ease: "easeOut",
              }}
            >

              {/* BREADCRUMB */}
              <div className="text-[12px] text-[#858779] mb-7 flex flex-wrap items-center gap-2">

                <Link to="/" className="hover:text-secondary hover:underline transition">
                  Home
                </Link>

                <span>/</span>

                <p className="hover:text-secondary ">
                  Shop
                </p>

              </div>

              <h1 className="text-5xl md:text-6xl xl:text-7xl font-primary text-secondary mt-5">
                Naturally one of a kind.
              </h1>

              <p className="mt-5 leading-7">
                Botanical pieces for your wardrobe, your home, your everyday.
                Printed with real leaves. Made to be loved for years.
              </p>

            </motion.div>

            {/* HERO IMAGE */}
            <motion.div
              className="w-full lg:w-1/2 overflow-hidden"
              initial={
                shouldReduceMotion
                  ? false
                  : { opacity: 0, scale: 1.05 }
              }
              animate={
                shouldReduceMotion
                  ? {}
                  : { opacity: 1, scale: 1 }
              }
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

            {/* TABS */}
            <ProductTabs
              activeTab={activeTab}
              setActiveTab={setActiveTab}
            />

            {/* SORTING */}
            <div className="flex items-center gap-2">
              <label htmlFor="product-sort">
                Sort By:
              </label>

              <ProductSort
                sortOption={sortOption}
                setSortOption={setSortOption}
              />
            </div>

          </motion.div>

          {/* FILTER + PRODUCT LIST */}
          <div className="flex flex-col md:flex-row gap-10">

            {/* LEFT SIDEBAR */}
            <motion.div
              className="md:w-64 shrink-0"
              initial={
                shouldReduceMotion
                  ? false
                  : { opacity: 0, x: -25 }
              }
              whileInView={
                shouldReduceMotion
                  ? {}
                  : { opacity: 1, x: 0 }
              }
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
            >
              <ProductFilter
                selectedProducts={selectedProducts}
                setSelectedProducts={setSelectedProducts}
                selectedMaterials={selectedMaterials}
                setSelectedMaterials={setSelectedMaterials}
                priceRange={priceRange}
                setPriceRange={setPriceRange}
              />
            </motion.div>

            {/* RIGHT PRODUCT LIST */}
            <div className="flex-1 min-w-0">

              {/* PRODUCT COUNT */}
              <motion.div
                className="flex items-center justify-between mb-6"
                layout
              >
                <p className="text-sm text-gray-500">
                  Showing {sortedProducts.length} products
                </p>
              </motion.div>

              {/* PRODUCT GRID */}
              {sortedProducts.length > 0 ? (

                <motion.div
                  layout
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-20"
                >

                  <AnimatePresence mode="popLayout">

                    {sortedProducts.map((product, index) => (
                      <motion.div
                        key={product.id}
                        layout
                        initial={
                          shouldReduceMotion
                            ? false
                            : {
                                opacity: 0,
                                y: 25,
                              }
                        }
                        animate={{
                          opacity: 1,
                          y: 0,
                        }}
                        exit={
                          shouldReduceMotion
                            ? {}
                            : {
                                opacity: 0,
                                scale: 0.95,
                              }
                        }
                        transition={{
                          duration: 0.45,
                          delay: shouldReduceMotion ? 0 : index * 0.07,
                          ease: "easeOut",
                          layout: {
                            duration: 0.35,
                          },
                        }}
                        className="group flex flex-col"
                      >

                        <Link to={`/products/${product.id}`}>

                          {/* PRODUCT IMAGE */}
                          <div className="overflow-hidden rounded-2xl">
                            <motion.img
                              src={product.image}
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
                          </div>

                          {/* PRODUCT NAME */}
                          <h2 className="mt-3 font-medium text-secondary group-hover:opacity-70 transition duration-300">
                            {product.name}
                          </h2>

                        </Link>

                        {/* PRODUCT PRICE */}
                        <p className="mt-1 text-secondary">
                          $ {product.price.toLocaleString("id-ID")}
                        </p>

                      </motion.div>
                    ))}

                  </AnimatePresence>

                </motion.div>

              ) : (

                /* EMPTY STATE */
                <motion.div
                  className="py-20 text-center"
                  initial={
                    shouldReduceMotion
                      ? false
                      : { opacity: 0, y: 15 }
                  }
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