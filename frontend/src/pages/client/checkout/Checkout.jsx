import { useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

import Topbar from "../../../components/client/Topbar";
import Navbar from "../../../components/client/Navbar";
import Footer from "../../../components/client/Footer";

import { useCart } from "../../../context/useCart";
import { useAuth } from "../../../context/useAuth";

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
  const { cartItems, updateQuantity, clearCart } = useCart();
  const { token } = useAuth();

  const [deliveryMethod, setDeliveryMethod] = useState("standard");
  const [formData, setFormData] = useState(initialFormData);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [orderResult, setOrderResult] = useState(null);
  const [paymentAccessToken, setPaymentAccessToken] = useState("");
  const [isCreatingPayment, setIsCreatingPayment] = useState(false);

  // ==========================================
  // DISCOUNT STATES
  // ==========================================

  const [promoCode, setPromoCode] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState(null);
  const [isApplyingDiscount, setIsApplyingDiscount] = useState(false);
  const [promoMessage, setPromoMessage] = useState("");
  const [promoError, setPromoError] = useState(false);

  // ==========================================
  // PRICE CALCULATION
  // ==========================================

  const subtotal = cartItems.reduce(
    (total, item) =>
      total + Number(item.price || 0) * Number(item.quantity || 0),
    0,
  );

  // Ongkir dikonfirmasi admin setelah pesanan masuk.
  const deliveryFee = 0;

  // Discount is valid only for the subtotal used during validation.
  // If cart quantity or contents change, the customer must reapply it.
  const isDiscountValid =
    appliedDiscount && Number(appliedDiscount.subtotal) === Number(subtotal);

  const discountAmount = isDiscountValid
    ? Number(appliedDiscount.discount_amount || 0)
    : 0;

  const total = Math.max(0, subtotal + deliveryFee - discountAmount);

  // ==========================================
  // APPLY DISCOUNT
  // ==========================================

  const handleApplyDiscount = async () => {
    setPromoMessage("");
    setPromoError(false);

    if (!promoCode.trim()) {
      setPromoError(true);
      setPromoMessage("Please enter a discount code.");
      return;
    }

    if (subtotal <= 0) {
      setPromoError(true);
      setPromoMessage("Your order subtotal is invalid.");
      return;
    }

    setIsApplyingDiscount(true);

    try {
      const response = await fetch(`${API_URL}/discounts/validate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token && {
            Authorization: `Bearer ${token}`,
          }),
        },
        body: JSON.stringify({
          code: promoCode.trim(),
          subtotal,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to apply discount code.");
      }

      setAppliedDiscount(data);
      setPromoCode(data.discount.code);
      setPromoError(false);
      setPromoMessage(data.message || "Discount applied successfully.");
    } catch (error) {
      console.error("Apply discount error:", error);

      setAppliedDiscount(null);
      setPromoError(true);
      setPromoMessage(error.message || "Failed to validate discount code.");
    } finally {
      setIsApplyingDiscount(false);
    }
  };

  // ==========================================
  // REMOVE DISCOUNT
  // ==========================================

  const handleRemoveDiscount = () => {
    setAppliedDiscount(null);
    setPromoCode("");
    setPromoMessage("");
    setPromoError(false);
  };

  // ==========================================
  // CREATE MIDTRANS PAYMENT
  // ==========================================

  const handlePayNow = async (orderId, accessToken) => {
    setIsCreatingPayment(true);
    setErrorMessage("");

    try {
      const response = await fetch(`${API_URL}/payments/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token && {
            Authorization: `Bearer ${token}`,
          }),
        },
        body: JSON.stringify({
          order_id: orderId,
          payment_access_token: accessToken,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to create payment.");
      }

      if (!data.payment?.redirect_url) {
        throw new Error("Midtrans payment URL is unavailable.");
      }

      // Redirect customer to Midtrans Snap.
      window.location.assign(data.payment.redirect_url);
    } catch (error) {
      console.error("Create payment error:", error);

      setErrorMessage(
        error.message || "Unable to open the payment page. Please try again.",
      );
    } finally {
      setIsCreatingPayment(false);
    }
  };

  // ==========================================
  // SUBMIT ORDER
  // ==========================================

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

    // Validate stock before submitting order.
    const invalidItem = cartItems.find(
      (item) =>
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.quantity) < 1 ||
        Number(item.quantity) > Number(item.stock),
    );

    if (invalidItem) {
      setErrorMessage(
        `Invalid quantity for ${invalidItem.name}. Available stock: ${invalidItem.stock}.`,
      );
      return;
    }

    // Check whether the applied discount still matches the cart.
    if (appliedDiscount && !isDiscountValid) {
      setErrorMessage(
        "Your cart has changed since the discount was applied. Please apply the discount code again.",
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

      // Only send the code, never the discount amount.
      if (isDiscountValid) {
        payload.discount_code = appliedDiscount.discount.code;
      }

      delete payload.agreed_to_terms;

      const response = await fetch(`${API_URL}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token && {
            Authorization: `Bearer ${token}`,
          }),
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to create order.");
      }

      // Save order and payment access token.
      setOrderResult(data.order);
      setPaymentAccessToken(data.order.payment_access_token || "");

      // Clear cart after successful order creation.
      clearCart();

      // Immediately create Midtrans payment session.
      if (!data.order.payment_access_token) {
        setErrorMessage(
          "Order created, but payment access token is missing. Please contact support.",
        );
        return;
      }

      await handlePayNow(data.order.id, data.order.payment_access_token);
    } catch (error) {
      console.error("Checkout error:", error);

      setErrorMessage(
        error.message || "Something went wrong. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // ==========================================
  // EMPTY CART
  // ==========================================

  if (!cartItems.length && !orderResult) {
    return (
      <main className="bg-primary text-secondary min-h-screen">
        <Topbar />
        <Navbar />

        <div className="container mx-auto py-20 px-4 text-center">
          <h1 className="text-3xl font-primary">Your cart is empty.</h1>

          <p className="text-sm text-gray-500 mt-3">
            Add something beautiful before checking out.
          </p>

          <Link to="/cart" className="inline-block mt-6 underline">
            Back to Cart
          </Link>
        </div>

        <Footer />
      </main>
    );
  }

  // ==========================================
  // CHECKOUT PAGE
  // ==========================================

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
            <motion.p variants={fadeUp} className="text-xs text-gray-500 mb-5">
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
                  A few details, and your little pieces of nature will be on
                  their way.
                </motion.p>
              </div>

              <motion.p variants={fadeUp} className="text-xs text-gray-500">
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

                <p className="text-sm">Thank you for choosing Arkaz.</p>

                <div className="mt-4 space-y-2 text-sm">
                  <p>
                    Order number: <strong>{orderResult.order_number}</strong>
                  </p>

                  <p>
                    Subtotal:{" "}
                    <strong>{formatRupiah(orderResult.subtotal)}</strong>
                  </p>

                  {Number(orderResult.discount_amount) > 0 && (
                    <>
                      <p>
                        Discount code:{" "}
                        <strong>{orderResult.discount_code}</strong>
                      </p>

                      <p>
                        Discount:{" "}
                        <strong>
                          -{formatRupiah(orderResult.discount_amount)}
                        </strong>
                      </p>
                    </>
                  )}

                  <p>
                    Total: <strong>{formatRupiah(orderResult.total)}</strong>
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

                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() =>
                      handlePayNow(orderResult.id, paymentAccessToken)
                    }
                    disabled={isCreatingPayment || !paymentAccessToken}
                    className="w-full md:w-auto px-8 py-3 bg-secondary text-primary text-sm uppercase tracking-wider hover:opacity-90 disabled:opacity-50"
                  >
                    {isCreatingPayment ? "Opening Payment..." : "Pay Now"}
                  </button>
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
                    promoCode={promoCode}
                    setPromoCode={(value) => {
                      setPromoCode(value);
                      setPromoMessage("");
                      setPromoError(false);
                    }}
                    appliedDiscount={isDiscountValid ? appliedDiscount : null}
                    discountAmount={discountAmount}
                    promoMessage={
                      appliedDiscount && !isDiscountValid
                        ? "Your cart has changed. Please apply the code again."
                        : promoMessage
                    }
                    promoError={
                      promoError || Boolean(appliedDiscount && !isDiscountValid)
                    }
                    isApplyingDiscount={isApplyingDiscount}
                    onApplyDiscount={handleApplyDiscount}
                    onRemoveDiscount={handleRemoveDiscount}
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
