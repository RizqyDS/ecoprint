
import { useState } from "react";
import { useLocation, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

import Topbar from "../../../components/client/Topbar";
import Navbar from "../../../components/client/Navbar";
import Footer from "../../../components/client/Footer";

import CheckoutProgress from "./components/CheckoutProgress";
import CheckoutForm from "./components/CheckoutForm";
import OrderSummary from "./components/OrderSummary";

// Animation variants
const fadeUp = {
  hidden: {
    opacity: 0,
    y: 20,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.6,
      ease: "easeOut",
    },
  },
};

const staggerContainer = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.15,
    },
  },
};

export default function Checkout() {
  const location = useLocation();

  const { product, quantity: initialQuantity } = location.state || {};

  const [quantity, setQuantity] = useState(initialQuantity || 1);
  const [deliveryMethod, setDeliveryMethod] = useState("standard");
  const [submitted, setSubmitted] = useState(false);

  if (!product) {
    return (
      <main className="bg-primary text-secondary min-h-screen">
        <Topbar />
        <Navbar />

        <motion.div
          className="container mx-auto py-20 px-4"
          variants={fadeUp}
          initial="hidden"
          animate="visible"
        >
          <h1 className="text-2xl font-semibold">
            Checkout data not found
          </h1>

          <Link
            to="/products"
            className="underline mt-4 inline-block"
          >
            Back to Products
          </Link>
        </motion.div>

        <Footer />
      </main>
    );
  }

  const subtotal = product.price * quantity;
  const deliveryFee = deliveryMethod === "standard" ? 6 : 0;
  const total = subtotal + deliveryFee;

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <>
      <Topbar />
      <Navbar />

      <main className="bg-primary text-secondary">
        <div className="container mx-auto px-5 py-12">

          {/* PAGE HEADER */}
          <motion.div
            className="mb-10"
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
          >
            {/* BREADCRUMB */}
            <motion.p
              variants={fadeUp}
              className="text-xs text-gray-500 mb-5"
            >
              <Link
                to="/"
                className="hover:underline transition"
              >
                HOME
              </Link>{" "}
              /{" "}
              <Link
                to="/products"
                className="hover:underline transition"
              >
                SHOP
              </Link>{" "}
              / YOUR ORDER
            </motion.p>

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">

              <div>
                <motion.h1
                  variants={fadeUp}
                  className="text-4xl md:text-5xl font-primary"
                >
                  Make it yours.
                </motion.h1>

                <motion.p
                  variants={fadeUp}
                  className="text-sm text-gray-500 mt-3"
                >
                  A few details, and your little piece of nature
                  will be on its way.
                </motion.p>
              </div>

              <motion.p
                variants={fadeUp}
                className="text-xs text-gray-500"
              >
                ♧ Safe & secure checkout
              </motion.p>

            </div>
          </motion.div>

          {/* CHECKOUT PROGRESS */}
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            transition={{ delay: 0.15 }}
          >
            <CheckoutProgress />
          </motion.div>

          {/* SUBMITTED MESSAGE */}
          <AnimatePresence>
            {submitted && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.35 }}
                className="bg-green-100 text-green-900 p-4 my-6 text-sm"
              >
                Your checkout information has been validated.
                Payment integration is not connected yet.
              </motion.div>
            )}
          </AnimatePresence>

          {/* CHECKOUT FORM */}
          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 lg:gap-14">

              {/* LEFT COLUMN */}
              <motion.div
                className="lg:col-span-2"
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.65,
                  ease: "easeOut",
                  delay: 0.2,
                }}
              >
                <CheckoutForm
                  product={product}
                  quantity={quantity}
                  setQuantity={setQuantity}
                  deliveryMethod={deliveryMethod}
                  setDeliveryMethod={setDeliveryMethod}
                />
              </motion.div>

              {/* RIGHT COLUMN */}
              <motion.div
                className="lg:col-span-1"
                initial={{ opacity: 0, x: 25 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  duration: 0.65,
                  ease: "easeOut",
                  delay: 0.3,
                }}
              >
                <OrderSummary
                  product={product}
                  quantity={quantity}
                  subtotal={subtotal}
                  deliveryFee={deliveryFee}
                  total={total}
                />
              </motion.div>

            </div>
          </form>

        </div>
      </main>

      <Footer />
    </>
  );
}