import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import Topbar from "../../components/client/Topbar";
import Navbar from "../../components/client/Navbar";
import Footer from "../../components/client/Footer";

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

const formatDateOnly = (date) => {
  if (!date) return "-";

  return new Date(date).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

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

export default function OrderDetail() {
  const { id } = useParams();
  const { token } = useAuth();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelMessage, setCancelMessage] = useState("");

  useEffect(() => {
    let isActive = true;

    const fetchOrder = async () => {
      try {
        const response = await fetch(`${API_URL}/orders/my-orders/${id}`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Failed to load order details.");
        }

        if (isActive) {
          setOrder(data.order);
        }
      } catch (error) {
        if (isActive) {
          setErrorMessage(error.message || "Unable to load order details.");
        }
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    };

    if (token && id) {
      fetchOrder();
    }

    return () => {
      isActive = false;
    };
  }, [token, id]);

  // CANCEL ORDER
  const handleCancelOrder = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this order? This action cannot be undone.",
    );

    if (!confirmed) return;

    setIsCancelling(true);
    setCancelMessage("");

    try {
      const response = await fetch(`${API_URL}/orders/my-orders/${id}/cancel`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to cancel order.");
      }

      setOrder((prev) => ({
        ...prev,
        ...data.order,
      }));

      setCancelMessage("Your order has been cancelled successfully.");
    } catch (error) {
      setCancelMessage(
        error.message || "Unable to cancel this order. Please try again.",
      );
    } finally {
      setIsCancelling(false);
    }
  };

  const address = [
    order?.street_address,
    order?.apartment,
    order?.city,
    order?.state,
    order?.postal_code,
    order?.country,
  ].filter(Boolean);

  const canCancelOrder =
    order?.order_status === "pending" && order?.payment_status === "unpaid";

  const discountAmount = Number(order?.discount_amount || 0);
  const hasDiscount = discountAmount > 0;

  return (
    <main className="bg-primary text-secondary min-h-screen">
      <Topbar />
      <Navbar />

      <section className="container mx-auto px-4 lg:px-8 py-14">
        {/* HEADER */}
        <div className="mb-8">
          <p className="text-xs text-gray-500 mb-5">
            <Link to="/" className="hover:underline">
              HOME
            </Link>
            {" / "}
            <Link to="/account" className="hover:underline">
              MY ACCOUNT
            </Link>
            {" / "}
            <Link to="/account/orders" className="hover:underline">
              MY ORDERS
            </Link>
            {" / ORDER DETAIL"}
          </p>

          <h1 className="text-4xl md:text-5xl font-primary">Order Details</h1>

          <p className="text-sm text-gray-500 mt-3">
            Complete information about your Arkaz order.
          </p>
        </div>

        <Link
          to="/account/orders"
          className="inline-block text-sm underline underline-offset-4 hover:opacity-60 mb-8"
        >
          ← Back to My Orders
        </Link>

        {/* LOADING */}
        {loading && (
          <div className="py-20 text-center">
            <p className="text-sm text-gray-500">Loading order details...</p>
          </div>
        )}

        {/* ERROR */}
        {!loading && errorMessage && (
          <div role="alert" className="bg-red-100 text-red-800 p-5 text-sm">
            {errorMessage}

            <div>
              <Link
                to="/account/orders"
                className="inline-block mt-4 underline"
              >
                Back to My Orders
              </Link>
            </div>
          </div>
        )}

        {/* ORDER CONTENT */}
        {!loading && !errorMessage && order && (
          <div className="space-y-7">
            {/* ORDER OVERVIEW */}
            <div className="border border-gray-200 p-5 md:p-7 bg-white/40">
              <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-5">
                <div>
                  <p className="text-xs text-gray-500 mb-2">ORDER NUMBER</p>

                  <h2 className="text-lg font-semibold break-all">
                    {order.order_number}
                  </h2>

                  <p className="text-xs text-gray-500 mt-2">
                    Placed on {formatDate(order.created_at)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <StatusBadge status={order.order_status} />
                  <StatusBadge status={order.payment_status} />
                  <StatusBadge status={order.shipping_status} />
                </div>
              </div>
            </div>

            {/* CANCEL ORDER MESSAGE */}
            {cancelMessage && (
              <div
                role="status"
                className={`p-4 text-sm ${
                  order.order_status === "cancelled"
                    ? "bg-green-100 text-green-800"
                    : "bg-red-100 text-red-800"
                }`}
              >
                {cancelMessage}
              </div>
            )}

            {/* CANCEL ORDER BUTTON */}
            {canCancelOrder && (
              <div className="border border-gray-200 p-5 md:p-6">
                <h3 className="font-semibold mb-2">Cancel This Order</h3>

                <p className="text-sm text-gray-500 mb-5">
                  You can cancel this order while it is still pending and
                  payment has not been made.
                </p>

                <button
                  type="button"
                  onClick={handleCancelOrder}
                  disabled={isCancelling}
                  className="px-6 py-3 bg-red-700 text-white text-sm hover:bg-red-800 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isCancelling ? "Cancelling..." : "Cancel Order"}
                </button>
              </div>
            )}

            {/* CUSTOMER INFORMATION */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
              <div className="border border-gray-200 p-5 md:p-7">
                <h3 className="font-semibold mb-5">Customer Information</h3>

                <div className="space-y-4 text-sm">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Full Name</p>
                    <p>
                      {order.first_name} {order.last_name}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500 mb-1">Email</p>
                    <p className="break-all">{order.email}</p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500 mb-1">Phone</p>
                    <p>{order.phone}</p>
                  </div>
                </div>
              </div>

              <div className="border border-gray-200 p-5 md:p-7">
                <h3 className="font-semibold mb-5">Delivery Information</h3>

                <div className="space-y-4 text-sm">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">
                      Delivery Method
                    </p>
                    <p className="capitalize">{order.delivery_method}</p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500 mb-1">
                      Delivery Address
                    </p>
                    <p>
                      {order.delivery_method === "pickup"
                        ? "Pickup"
                        : address.length
                          ? address.join(", ")
                          : "-"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500 mb-1">
                      Preferred Dispatch Date
                    </p>
                    <p>{formatDateOnly(order.preferred_dispatch_date)}</p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500 mb-1">Need By Date</p>
                    <p>{formatDateOnly(order.need_by_date)}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* ORDER ITEMS */}
            <div className="border border-gray-200 p-5 md:p-7">
              <h3 className="font-semibold mb-6">Ordered Products</h3>

              <div className="space-y-5">
                {(order.items || []).map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row sm:justify-between gap-3 border-b border-gray-100 pb-5"
                  >
                    <div>
                      <p className="font-medium text-sm">{item.product_name}</p>

                      <p className="text-xs text-gray-500 mt-1">
                        {formatRupiah(item.product_price)} × {item.quantity}
                      </p>
                    </div>

                    <p className="font-medium text-sm">
                      {formatRupiah(item.subtotal)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="max-w-sm ml-auto mt-6 space-y-3 text-sm">
                {/* SUBTOTAL */}
                <div className="flex justify-between">
                  <span className="text-gray-500">Subtotal</span>
                  <span>{formatRupiah(order.subtotal)}</span>
                </div>

                {/* SHIPPING FEE */}
                <div className="flex justify-between">
                  <span className="text-gray-500">Shipping Fee</span>
                  <span>{formatRupiah(order.shipping_fee)}</span>
                </div>

                {/* PROMO DISCOUNT */}
                <div className="flex justify-between gap-4">
                  <div>
                    <span className="text-gray-500">Promo Discount</span>

                    {hasDiscount && order.discount_code && (
                      <p className="text-xs text-green-700 font-medium mt-1">
                        {order.discount_code}
                      </p>
                    )}
                  </div>

                  <span
                    className={`font-medium ${
                      hasDiscount ? "text-green-700" : "text-gray-500"
                    }`}
                  >
                    {hasDiscount
                      ? `-${formatRupiah(discountAmount)}`
                      : formatRupiah(0)}
                  </span>
                </div>

                {/* TOTAL */}
                <div className="flex justify-between border-t border-gray-200 pt-4 font-semibold">
                  <span>Total</span>
                  <span className="text-lg">{formatRupiah(order.total)}</span>
                </div>
              </div>
            </div>

            {/* ADDITIONAL INFORMATION */}
            <div className="border border-gray-200 p-5 md:p-7">
              <h3 className="font-semibold mb-5">Additional Information</h3>

              <div className="space-y-4 text-sm">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Is this a gift?</p>
                  <p>{order.is_gift ? "Yes" : "No"}</p>
                </div>

                {order.gift_note && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Gift Note</p>
                    <p>{order.gift_note}</p>
                  </div>
                )}

                {order.order_notes && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Order Notes</p>
                    <p>{order.order_notes}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      <Footer />
    </main>
  );
}
