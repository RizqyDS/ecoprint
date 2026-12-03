import { useState } from "react";
import { useLocation, Link } from "react-router-dom";

import Topbar from "../../../components/client/Topbar";
import Navbar from "../../../components/client/Navbar";
import Footer from "../../../components/client/Footer";

import CheckoutProgress from "./components/CheckoutProgress";
import CheckoutForm from "./components/CheckoutForm";
import OrderSummary from "./components/OrderSummary";

export default function Checkout() {
  const location = useLocation();

  const { product, quantity: initialQuantity } = location.state || {};

  const [quantity, setQuantity] = useState(initialQuantity || 1);
  const [deliveryMethod, setDeliveryMethod] = useState("standard");
  const [submitted, setSubmitted] = useState(false);

  if (!product) {
    return (
      <div className="container mx-auto py-20 px-4">
        <h1 className="text-2xl font-semibold">
          Checkout data not found
        </h1>
        <Link to="/products" className="underline mt-4 inline-block">
          Back to Products
        </Link>
      </div>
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
          <div className="mb-10">
            <p className="text-xs text-gray-500 mb-5">
              <Link to="/" className="hover:underline">
                HOME
              </Link>{" "}
              /{" "}
              <Link to="/products" className="hover:underline">
                SHOP
              </Link>{" "}
              / YOUR ORDER
            </p>

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h1 className="text-4xl md:text-5xl font-primary">
                  Make it yours.
                </h1>

                <p className="text-sm text-gray-500 mt-3">
                  A few details, and your little piece of nature
                  will be on its way.
                </p>
              </div>

              <p className="text-xs text-gray-500">
                ♧ Safe & secure checkout
              </p>
            </div>
          </div>

          <CheckoutProgress />

          {submitted && (
            <div className="bg-green-100 text-green-900 p-4 my-6 text-sm">
              Your checkout information has been validated.
              Payment integration is not connected yet.
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 lg:gap-14">

              {/* LEFT COLUMN */}
              <div className="lg:col-span-2">
                <CheckoutForm
                  product={product}
                  quantity={quantity}
                  setQuantity={setQuantity}
                  deliveryMethod={deliveryMethod}
                  setDeliveryMethod={setDeliveryMethod}
                />
              </div>

              {/* RIGHT COLUMN */}
              <div className="lg:col-span-1">
                <OrderSummary
                  product={product}
                  quantity={quantity}
                  subtotal={subtotal}
                  deliveryFee={deliveryFee}
                  total={total}
                />
              </div>

            </div>
          </form>

        </div>
      </main>

      <Footer />
    </>
  );
}