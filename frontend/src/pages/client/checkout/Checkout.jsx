
import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

import Topbar from "../../../components/client/Topbar";
import Navbar from "../../../components/client/Navbar";
import Footer from "../../../components/client/Footer";

import { useCart } from "../../../context/useCart";

import CheckoutProgress from "./components/CheckoutProgress";
import CheckoutForm from "./components/CheckoutForm";
import OrderSummary from "./components/OrderSummary";

const API_URL = "http://localhost:5001/api";

const formatRupiah = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value || 0);

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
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

const initialFormData = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  street_address: "",
  apartment: "",
  city: "",
  state: "",
  postal_code: "",
  country: "Indonesia",
  preferred_dispatch_date: "",
  need_by_date: "",
  is_gift: false,
  gift_note: "",
  order_notes: "",
  agreed_to_terms: false,
};

export default function Checkout() {
  const {
    cartItems,
    updateQuantity,
    clearCart,
  } = useCart();

  const [deliveryMethod, setDeliveryMethod] = useState("standard");
  const [formData, setFormData] = useState(initialFormData);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [orderResult, setOrderResult] = useState(null);

  const subtotal = cartItems.reduce(
    (total, item) =>
      total + Number(item.price || 0) * Number(item.quantity || 0),
    0
  );

  // Ongkir dikonfirmasi admin setelah pesanan masuk.
  const deliveryFee = 0;
  const total = subtotal + deliveryFee;

  const handleSubmit = async (e) => {
    e.preventDefault();

    setErrorMessage("");

    if (!cartItems.length) {
      setErrorMessage("Your shopping cart is empty.");
      return;
    }

    if (!formData.agreed_to_terms) {
      setErrorMessage("Please agree to the terms and conditions.");
      return;
    }

    if (deliveryMethod === "standard") {
      const requiredFields = [
        formData.street_address,
        formData.city,
        formData.state,
        formData.postal_code,
        formData.country,
      ];

      if (requiredFields.some((value) => !String(value || "").trim())) {
        setErrorMessage("Please complete your delivery address.");
        return;
      }
    }

    // Validasi stok sebelum mengirim pesanan.
    const invalidItem = cartItems.find(
      (item) =>
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.quantity) < 1 ||
        Number(item.quantity) > Number(item.stock)
    );

    if (invalidItem) {
      setErrorMessage(
        `Invalid quantity for ${invalidItem.name}. Available stock: ${invalidItem.stock}.`
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        ...formData,
        delivery_method: deliveryMethod,
        items: cartItems.map((item) => ({
          product_id: item.id,
          quantity: Number(item.quantity),
        })),
      };

      delete payload.agreed_to_terms;

      const response = await fetch(`${API_URL}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to create order.");
      }

      // Kosongkan cart hanya setelah pesanan berhasil dibuat.
      setOrderResult(data.order);
      clearCart();
    } catch (error) {
      console.error("Checkout error:", error);

      setErrorMessage(
        error.message || "Something went wrong. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!cartItems.length && !orderResult) {
    return (
      <main className="bg-primary text-secondary min-h-screen">
        <Topbar />
        <Navbar />

        <div className="container mx-auto py-20 px-4 text-center">
          <h1 className="text-3xl font-primary">
            Your cart is empty.
          </h1>

          <p className="text-sm text-gray-500 mt-3">
            Add something beautiful before checking out.
          </p>

          <Link
            to="/cart"
            className="inline-block mt-6 underline"
          >
            Back to Cart
          </Link>
        </div>

        <Footer />
      </main>
    );
  }

  return (
    <>
      <Topbar />
      <Navbar />

      <main className="bg-primary text-secondary min-h-screen">
        <div className="container mx-auto px-4 lg:px-8 py-12">

          {/* PAGE HEADER */}
          <motion.div
            className="mb-10"
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
          >
            <motion.p
              variants={fadeUp}
              className="text-xs text-gray-500 mb-5"
            >
              <Link to="/" className="hover:underline">
                HOME
              </Link>{" "}
              /{" "}
              <Link to="/products" className="hover:underline">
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
                  A few details, and your little pieces of nature
                  will be on their way.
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

          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            transition={{ delay: 0.15 }}
          >
            <CheckoutProgress />
          </motion.div>

          {/* ORDER SUCCESS */}
          <AnimatePresence>
            {orderResult && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-green-100 text-green-900 p-6 my-8"
              >
                <h2 className="text-xl font-semibold mb-2">
                  Your order has been received!
                </h2>

                <p className="text-sm">
                  Thank you for choosing Arkaz.
                </p>

                <div className="mt-4 space-y-2 text-sm">
                  <p>
                    Order number:{" "}
                    <strong>{orderResult.order_number}</strong>
                  </p>

                  <p>
                    Total:{" "}
                    <strong>
                      {formatRupiah(orderResult.total)}
                    </strong>
                  </p>

                  <p>
                    Payment status:{" "}
                    <strong>{orderResult.payment_status}</strong>
                  </p>

                  <p>
                    Shipping status:{" "}
                    <strong>{orderResult.shipping_status}</strong>
                  </p>
                </div>

                <Link
                  to="/products"
                  className="inline-block mt-6 underline text-sm"
                >
                  Continue shopping
                </Link>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ERROR MESSAGE */}
          {errorMessage && (
            <div
              role="alert"
              className="bg-red-100 text-red-800 p-4 my-6 text-sm"
            >
              {errorMessage}
            </div>
          )}

          {/* CHECKOUT FORM */}
          {!orderResult && (
            <form onSubmit={handleSubmit}>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 lg:gap-14">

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
                    cartItems={cartItems}
                    updateQuantity={updateQuantity}
                    deliveryMethod={deliveryMethod}
                    setDeliveryMethod={setDeliveryMethod}
                    formData={formData}
                    setFormData={setFormData}
                  />
                </motion.div>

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
                    cartItems={cartItems}
                    subtotal={subtotal}
                    deliveryFee={deliveryFee}
                    total={total}
                    deliveryMethod={deliveryMethod}
                    isSubmitting={isSubmitting}
                  />
                </motion.div>

              </div>
            </form>
          )}

        </div>
      </main>

      <Footer />
    </>
  );
}
