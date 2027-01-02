import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import Topbar from "../../components/client/Topbar";
import Navbar from "../../components/client/Navbar";
import Footer from "../../components/client/Footer";

import ChatSocketTest from "../../components/ChatSocketTest";

import { useAuth } from "../../context/useAuth";

const API_URL = "http://localhost:5001/api";

const formatRupiah = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const formatDate = (date) =>
  new Date(date).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const statusStyle = (status) => {
  const styles = {
    pending: "bg-yellow-100 text-yellow-800",
    confirmed: "bg-blue-100 text-blue-800",
    processing: "bg-indigo-100 text-indigo-800",
    shipped: "bg-purple-100 text-purple-800",
    completed: "bg-green-100 text-green-800",
    cancelled: "bg-red-100 text-red-800",
    unpaid: "bg-yellow-100 text-yellow-800",
    paid: "bg-green-100 text-green-800",
  };

  return (
    styles[String(status || "").toLowerCase()] || "bg-gray-100 text-gray-700"
  );
};

function StatusBadge({ status }) {
  return (
    <span
      className={`inline-block px-3 py-1 rounded-full text-xs font-medium capitalize ${statusStyle(status)}`}
    >
      {status || "-"}
    </span>
  );
}

export default function MyOrders() {
  const { token } = useAuth();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const [paymentLoadingId, setPaymentLoadingId] = useState(null);
  const [paymentError, setPaymentError] = useState("");

  // ==========================================
  // FETCH CUSTOMER ORDERS
  // ==========================================

  useEffect(() => {
    let isActive = true;

    const fetchOrders = async () => {
      try {
        const response = await fetch(`${API_URL}/orders/my-orders`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Failed to load your orders.");
        }

        if (isActive) {
          setOrders(data.orders || []);
        }
      } catch (error) {
        if (isActive) {
          setErrorMessage(error.message || "Unable to load your orders.");
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    if (token) {
      fetchOrders();
    }

    return () => {
      isActive = false;
    };
  }, [token]);

  // ==========================================
  // REOPEN PAYMENT
  // ==========================================

  const handlePayNow = async (orderId) => {
    if (!token || paymentLoadingId !== null) return;

    setPaymentLoadingId(orderId);
    setPaymentError("");

    try {
      const response = await fetch(`${API_URL}/payments/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          order_id: orderId,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to open payment. Please try again.",
        );
      }

      if (!data.payment?.redirect_url) {
        throw new Error("Payment URL is unavailable.");
      }

      window.location.assign(data.payment.redirect_url);
    } catch (error) {
      setPaymentError(error.message || "Payment could not be opened.");
      setPaymentLoadingId(null);
    }
  };

  return (
    <main className="bg-primary text-secondary min-h-screen">
      <Topbar />
      <Navbar />
      <ChatSocketTest />
      <section className="container mx-auto px-4 lg:px-8 py-14">
        {/* PAGE HEADER */}

        <div className="mb-10">
          <p className="text-xs text-gray-500 mb-5">
            <Link to="/" className="hover:underline">
              HOME
            </Link>
            {" / "}
            <Link to="/account" className="hover:underline">
              MY ACCOUNT
            </Link>
            {" / MY ORDERS"}
          </p>

          <h1 className="text-4xl md:text-5xl font-primary">My Orders</h1>

          <p className="text-sm text-gray-500 mt-3">
            Keep track of your Arkaz orders and their latest status.
          </p>
        </div>

        {/* BACK TO ACCOUNT */}

        <div className="mb-8">
          <Link
            to="/account"
            className="text-sm underline underline-offset-4 hover:opacity-60"
          >
            ← Back to My Account
          </Link>
        </div>

        {/* LOADING */}

        {loading && (
          <div className="py-20 text-center">
            <p className="text-sm text-gray-500">Loading your orders...</p>
          </div>
        )}

        {/* ERROR */}

        {!loading && errorMessage && (
          <div role="alert" className="bg-red-100 text-red-800 p-5 text-sm">
            {errorMessage}
          </div>
        )}

        {/* EMPTY ORDERS */}

        {!loading && !errorMessage && orders.length === 0 && (
          <div className="border border-gray-200 p-10 md:p-16 text-center">
            <h2 className="text-2xl font-primary mb-3">No orders yet.</h2>

            <p className="text-sm text-gray-500">
              Your order history will appear here once you place an order.
            </p>

            <Link
              to="/products"
              className="inline-block mt-7 px-7 py-3 bg-secondary text-primary text-sm hover:opacity-80 transition"
            >
              Explore Products
            </Link>
          </div>
        )}

        {/* ORDER LIST */}

        {!loading && !errorMessage && orders.length > 0 && (
          <div className="space-y-7">
            {orders.map((order) => {
              const isUnpaid = ["unpaid", "pending"].includes(
                String(order.payment_status || "").toLowerCase(),
              );

              const canPay = isUnpaid && order.order_status !== "cancelled";

              return (
                <article
                  key={order.id}
                  className="border border-gray-200 bg-white/40"
                >
                  {/* ORDER HEADER */}

                  <div className="p-5 md:p-7 border-b border-gray-200">
                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
                      <div>
                        <p className="text-xs text-gray-500 mb-2">
                          ORDER NUMBER
                        </p>

                        <h2 className="font-semibold text-sm md:text-base break-all">
                          {order.order_number}
                        </h2>

                        <p className="text-xs text-gray-500 mt-2">
                          {formatDate(order.created_at)}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <StatusBadge status={order.order_status} />
                        <StatusBadge status={order.payment_status} />
                      </div>
                    </div>
                  </div>

                  {/* ORDER BODY */}

                  <div className="p-5 md:p-7">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-7">
                      <div>
                        <p className="text-xs text-gray-500 mb-2">
                          DELIVERY METHOD
                        </p>

                        <p className="text-sm capitalize">
                          {order.delivery_method}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-500 mb-2">
                          SHIPPING STATUS
                        </p>

                        <StatusBadge status={order.shipping_status} />
                      </div>

                      <div>
                        <p className="text-xs text-gray-500 mb-2">TOTAL</p>

                        <p className="font-semibold text-lg">
                          {formatRupiah(order.total)}
                        </p>
                      </div>
                    </div>

                    {/* ORDER ITEMS */}

                    <div className="border-t border-gray-200 pt-6">
                      <h3 className="text-sm font-semibold mb-5">
                        Order Details
                      </h3>

                      <div className="space-y-4">
                        {(order.items || []).map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <div>
                              <p className="text-sm font-medium">
                                {item.product_name}
                              </p>

                              <p className="text-xs text-gray-500 mt-1">
                                {formatRupiah(item.product_price)} ×{" "}
                                {item.quantity}
                              </p>
                            </div>

                            <p className="text-sm font-medium">
                              {formatRupiah(item.subtotal)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* TOTAL SUMMARY */}

                    <div className="border-t border-gray-200 mt-6 pt-5">
                      <div className="flex justify-between text-sm mb-2">
                        <span className="text-gray-500">Subtotal</span>

                        <span>{formatRupiah(order.subtotal)}</span>
                      </div>

                      <div className="flex justify-between text-sm mb-4">
                        <span className="text-gray-500">Shipping fee</span>

                        <span>{formatRupiah(order.shipping_fee)}</span>
                      </div>

                      <div className="flex justify-between items-center border-t border-gray-200 pt-4">
                        <span className="font-semibold text-sm">Total</span>

                        <span className="font-semibold text-lg">
                          {formatRupiah(order.total)}
                        </span>
                      </div>
                    </div>

                    {/* ACTIONS */}

                    <div className="border-t border-gray-200 mt-6 pt-5">
                      <div className="flex flex-wrap items-center gap-3">
                        <Link
                          to={`/account/orders/${order.id}`}
                          className="inline-block px-6 py-3 bg-secondary text-primary text-sm hover:opacity-80 transition"
                        >
                          View Details
                        </Link>

                        {canPay && (
                          <button
                            type="button"
                            onClick={() => handlePayNow(order.id)}
                            disabled={paymentLoadingId !== null}
                            className="inline-block px-6 py-3 bg-[#284333] text-white text-sm hover:opacity-80 transition disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {paymentLoadingId === order.id
                              ? "Opening Payment..."
                              : "Pay Now"}
                          </button>
                        )}
                      </div>

                      {paymentError && (
                        <p role="alert" className="text-sm text-red-600 mt-3">
                          {paymentError}
                        </p>
                      )}

                      {canPay && (
                        <p className="text-xs text-gray-500 mt-3">
                          Your payment is still pending. Continue your payment
                          to complete this order.
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <Footer />
    </main>
  );
}
