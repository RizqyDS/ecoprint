import { useEffect, useMemo, useState } from "react";
import {
  FiShoppingBag,
  FiClock,
  FiPackage,
  FiCheckCircle,
  FiSearch,
  FiDownload,
  FiArrowUpRight,
  FiRefreshCw,
  FiX,
  FiMapPin,
  FiUser,
  FiGift,
  FiFileText,
  FiTruck,
  FiTag,
} from "react-icons/fi";

import AdminLayout from "../../components/admin/AdminLayout";

const API_URL = "http://localhost:5001/api";

const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "completed",
  "cancelled",
];

export default function AdminOrder() {
  const [orders, setOrders] = useState([]);

  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [deliveryFilter, setDeliveryFilter] = useState("all");

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // ORDER DETAIL
  const [selectedOrder, setSelectedOrder] = useState(null);

  // UPDATE ORDER STATUS
  const [newOrderStatus, setNewOrderStatus] = useState("");
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [statusError, setStatusError] = useState("");

  // ==========================================
  // FETCH ORDERS
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    const fetchOrders = async () => {
      try {
        const token = localStorage.getItem("arkaz-token");

        if (!token) {
          throw new Error(
            "Authentication token not found. Please log in again."
          );
        }

        const response = await fetch(`${API_URL}/orders/admin/all`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          signal: controller.signal,
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Failed to retrieve orders.");
        }

        setOrders(data.orders || []);
        setErrorMessage("");
      } catch (error) {
        if (error.name === "AbortError") return;

        console.error("Fetch orders error:", error);
        setErrorMessage(
          error.message || "Something went wrong while loading orders."
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };

    fetchOrders();

    return () => controller.abort();
  }, []);

  // ==========================================
  // REFRESH ORDERS
  // ==========================================

  const refreshOrders = async () => {
    try {
      setIsLoading(true);
      setErrorMessage("");

      const token = localStorage.getItem("arkaz-token");

      if (!token) {
        throw new Error("Authentication token not found.");
      }

      const response = await fetch(`${API_URL}/orders/admin/all`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to refresh orders.");
      }

      setOrders(data.orders || []);

      if (selectedOrder) {
        const updatedOrder = (data.orders || []).find(
          (order) => String(order.id) === String(selectedOrder.id)
        );

        setSelectedOrder(updatedOrder || null);
      }
    } catch (error) {
      console.error("Refresh orders error:", error);
      setErrorMessage(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // ==========================================
  // UPDATE ORDER STATUS
  // ==========================================

  const updateOrderStatus = async () => {
    if (!selectedOrder || !newOrderStatus) return;

    if (newOrderStatus === selectedOrder.order_status) {
      setStatusError("Please select a different order status.");
      setStatusMessage("");
      return;
    }

    try {
      setIsUpdatingStatus(true);
      setStatusError("");
      setStatusMessage("");

      const token = localStorage.getItem("arkaz-token");

      if (!token) {
        throw new Error("Authentication token not found.");
      }

      const response = await fetch(
        `${API_URL}/orders/${selectedOrder.id}/status`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            order_status: newOrderStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to update order status.");
      }

      const updatedOrder = {
        ...selectedOrder,
        ...data.order,
        items: selectedOrder.items || [],
      };

      setOrders((previousOrders) =>
        previousOrders.map((order) =>
          String(order.id) === String(updatedOrder.id)
            ? updatedOrder
            : order
        )
      );

      setSelectedOrder(updatedOrder);
      setNewOrderStatus(data.order.order_status);
      setStatusMessage("Order status updated successfully.");
    } catch (error) {
      console.error("Update order status error:", error);
      setStatusError(error.message || "Failed to update order status.");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // ==========================================
  // ORDER STATISTICS
  // ==========================================

  const totalOrders = orders.length;

  const pendingOrders = orders.filter(
    (order) => order.order_status === "pending"
  ).length;

  const processingOrders = orders.filter(
    (order) => order.order_status === "processing"
  ).length;

  const completedOrders = orders.filter(
    (order) => order.order_status === "completed"
  ).length;

  const shippedOrders = orders.filter(
    (order) => order.order_status === "shipped"
  ).length;

  const cancelledOrders = orders.filter(
    (order) => order.order_status === "cancelled"
  ).length;

  const totalRevenue = orders
    .filter((order) => order.payment_status === "paid")
    .reduce((total, order) => total + Number(order.total || 0), 0);

  // ==========================================
  // DISCOUNT STATISTICS
  // ==========================================

  const discountedOrders = orders.filter(
    (order) => Number(order.discount_amount || 0) > 0
  );

  const totalDiscountGiven = discountedOrders.reduce(
    (total, order) => total + Number(order.discount_amount || 0),
    0
  );

  // ==========================================
  // FORMAT CURRENCY
  // ==========================================

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(Number(amount) || 0);
  };

  // ==========================================
  // FORMAT DATE
  // ==========================================

  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatDateTime = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // ==========================================
  // STATUS STYLE
  // ==========================================

  const getStatusStyle = (status) => {
    const styles = {
      pending: "bg-[#f7ecd5] text-[#a56a1c]",
      confirmed: "bg-blue-100 text-blue-700",
      processing: "bg-blue-100 text-blue-700",
      shipped: "bg-purple-100 text-purple-700",
      completed: "bg-[#e8eddf] text-[#426653]",
      cancelled: "bg-red-100 text-red-700",
    };

    return styles[status] || "bg-gray-100 text-gray-600";
  };

  const getStatusLabel = (status) => {
    const labels = {
      pending: "Pending",
      confirmed: "Confirmed",
      processing: "Processing",
      shipped: "Shipped",
      completed: "Completed",
      cancelled: "Cancelled",
      unpaid: "Unpaid",
      paid: "Paid",
      failed: "Failed",
      refunded: "Refunded",
    };

    return labels[status] || status || "-";
  };

  const getPaymentStyle = (status) => {
    const styles = {
      unpaid: "bg-[#f7ecd5] text-[#a56a1c]",
      pending: "bg-blue-100 text-blue-700",
      paid: "bg-[#e8eddf] text-[#426653]",
      failed: "bg-red-100 text-red-700",
      refunded: "bg-purple-100 text-purple-700",
    };

    return styles[status] || "bg-gray-100 text-gray-600";
  };

  // ==========================================
  // FILTER ORDERS
  // ==========================================

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const searchValue = search.toLowerCase();

      const customerName =
        `${order.first_name || ""} ${order.last_name || ""}`.toLowerCase();

      const orderNumber = (order.order_number || "").toLowerCase();
      const email = (order.email || "").toLowerCase();
      const discountCode = (order.discount_code || "").toLowerCase();

      const matchSearch =
        orderNumber.includes(searchValue) ||
        customerName.includes(searchValue) ||
        email.includes(searchValue) ||
        discountCode.includes(searchValue);

      const matchTab =
        activeTab === "all" || order.order_status === activeTab;

      const matchDelivery =
        deliveryFilter === "all" ||
        order.delivery_method === deliveryFilter;

      return matchSearch && matchTab && matchDelivery;
    });
  }, [orders, search, activeTab, deliveryFilter]);

  // ==========================================
  // EXPORT CSV
  // ==========================================

  const exportOrders = () => {
    const headers = [
      "Order Number",
      "Customer",
      "Email",
      "Phone",
      "Date",
      "Delivery Method",
      "Items",
      "Subtotal",
      "Discount Code",
      "Discount Amount",
      "Shipping Fee",
      "Total",
      "Payment Status",
      "Order Status",
    ];

    const rows = filteredOrders.map((order) => [
      order.order_number,
      `${order.first_name || ""} ${order.last_name || ""}`.trim(),
      order.email,
      order.phone,
      formatDate(order.created_at),
      order.delivery_method,
      (order.items || []).reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
      ),
      order.subtotal,
      order.discount_code || "",
      order.discount_amount || 0,
      order.shipping_fee,
      order.total,
      order.payment_status,
      order.order_status,
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "arkaz-orders.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  // ==========================================
  // ORDER DETAIL HELPERS
  // ==========================================

  const openOrderDetail = (order) => {
    setSelectedOrder(order);
    setNewOrderStatus(order.order_status);
    setStatusMessage("");
    setStatusError("");
  };

  const closeOrderDetail = () => {
    setSelectedOrder(null);
    setNewOrderStatus("");
    setStatusMessage("");
    setStatusError("");
  };

  const isGiftOrder =
    selectedOrder?.is_gift === true ||
    selectedOrder?.is_gift === "true";

  const selectedDiscountAmount = Number(
    selectedOrder?.discount_amount || 0
  );

  const hasSelectedDiscount = selectedDiscountAmount > 0;

  // ==========================================
  // STATISTICS DATA
  // ==========================================

  const statistics = [
    {
      label: "Total orders",
      value: totalOrders,
      note: "All recorded orders",
      icon: FiShoppingBag,
    },
    {
      label: "Pending orders",
      value: pendingOrders,
      note: "Waiting for confirmation",
      icon: FiClock,
    },
    {
      label: "Processing",
      value: processingOrders,
      note: "Being prepared",
      icon: FiPackage,
    },
    {
      label: "Completed",
      value: completedOrders,
      note: "Successfully completed",
      icon: FiCheckCircle,
    },
  ];

  // ==========================================
  // TABS DATA
  // ==========================================

  const tabs = [
    { label: "All orders", value: "all", count: totalOrders },
    { label: "Pending", value: "pending", count: pendingOrders },
    { label: "Processing", value: "processing", count: processingOrders },
    { label: "Shipped", value: "shipped", count: shippedOrders },
    { label: "Completed", value: "completed", count: completedOrders },
    { label: "Cancelled", value: "cancelled", count: cancelledOrders },
  ];

  // ==========================================
  // RENDER
  // ==========================================

  return (
    <AdminLayout>
      <div className="container mx-auto px-4 lg:px-8 space-y-6">

        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-4xl font-primary text-[#284333]">
              Orders & Bookings
            </h1>
            <p className="text-sm text-[#858779] mt-2">
              Every order tells a story. Keep each one moving thoughtfully.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={refreshOrders}
              disabled={isLoading}
              className="flex items-center justify-center gap-2 border border-[#deded3] text-[#284333] px-5 py-3 rounded text-sm hover:bg-[#f0f1e9] transition disabled:opacity-50"
            >
              <FiRefreshCw
                size={16}
                className={isLoading ? "animate-spin" : ""}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={exportOrders}
              disabled={filteredOrders.length === 0}
              className="flex items-center justify-center gap-2 bg-[#284d3b] text-white px-5 py-3 rounded text-sm hover:bg-[#365b47] transition disabled:opacity-50"
            >
              <FiDownload size={16} />
              Export orders
            </button>
          </div>
        </div>

        {/* ERROR MESSAGE */}
        {errorMessage && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded p-4 text-sm">
            <p className="font-medium">Unable to load orders</p>
            <p className="mt-1">{errorMessage}</p>
          </div>
        )}

        {/* STATISTICS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {statistics.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="bg-[#fffefa] border border-[#deded3] rounded p-5"
              >
                <div className="flex justify-between items-center">
                  <p className="text-xs text-[#858779]">{item.label}</p>
                  <Icon size={19} className="text-[#426653]" />
                </div>

                <h2 className="text-3xl text-[#284333] mt-3">
                  {isLoading ? "—" : item.value}
                </h2>

                <p className="text-xs text-[#858779] mt-2">{item.note}</p>
              </div>
            );
          })}
        </div>

        {/* DISCOUNT SUMMARY */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-[#fffefa] border border-[#deded3] rounded p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-[#858779]">
                Orders using discount
              </p>
              <FiTag size={19} className="text-[#426653]" />
            </div>

            <h2 className="text-2xl text-[#284333] mt-3">
              {isLoading ? "—" : discountedOrders.length}
            </h2>

            <p className="text-xs text-[#858779] mt-2">
              Orders with successfully applied promo codes
            </p>
          </div>

          <div className="bg-[#fffefa] border border-[#deded3] rounded p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-[#858779]">
                Total discounts given
              </p>
              <FiTag size={19} className="text-[#426653]" />
            </div>

            <h2 className="text-2xl text-[#284333] mt-3">
              {isLoading ? "—" : formatCurrency(totalDiscountGiven)}
            </h2>

            <p className="text-xs text-[#858779] mt-2">
              Total discount amount across all orders
            </p>
          </div>
        </div>

        {/* REVENUE SUMMARY */}
        <div className="bg-[#284d3b] text-white rounded p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-sm text-[#d6e1d6]">
              Revenue from paid orders
            </p>
            <h2 className="text-3xl mt-2">
              {formatCurrency(totalRevenue)}
            </h2>
          </div>

          <div className="flex items-center gap-2 text-sm text-[#d6e1d6]">
            <FiArrowUpRight size={18} />
            <span>
              {orders.filter((order) => order.payment_status === "paid").length}{" "}
              paid orders
            </span>
          </div>
        </div>

        {/* ORDERS TABLE */}
        <div className="bg-[#fffefa] border border-[#deded3] rounded overflow-hidden">

          {/* TABS */}
          <div className="px-5 pt-5">
            <div className="flex gap-6 border-b border-[#deded3] text-sm overflow-x-auto">
              {tabs.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setActiveTab(tab.value)}
                  className={`pb-3 whitespace-nowrap transition ${
                    activeTab === tab.value
                      ? "border-b-2 border-[#284d3b] text-[#284d3b] font-semibold"
                      : "text-[#858779] hover:text-[#284d3b]"
                  }`}
                >
                  {tab.label} {tab.count}
                </button>
              ))}
            </div>
          </div>

          {/* SEARCH AND FILTER */}
          <div className="p-5 flex flex-col lg:flex-row gap-3 justify-between">
            <div className="flex items-center gap-2 bg-[#f6f5ef] px-3 py-3 rounded w-full lg:max-w-sm">
              <FiSearch className="text-[#858779]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order, customer or promo code..."
                className="bg-transparent text-sm outline-none w-full"
              />
            </div>

            <select
              value={deliveryFilter}
              onChange={(e) => setDeliveryFilter(e.target.value)}
              className="border border-[#deded3] rounded px-3 py-2 text-sm bg-white outline-none"
            >
              <option value="all">All delivery methods</option>
              <option value="standard">Standard Delivery</option>
              <option value="pickup">Studio Pickup</option>
            </select>
          </div>

          {/* TABLE */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left whitespace-nowrap">
              <thead className="bg-[#f0f1e9] text-[#858779] text-xs">
                <tr>
                  <th className="px-5 py-4">Order</th>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4">Items</th>
                  <th className="px-5 py-4">Promo</th>
                  <th className="px-5 py-4">Total</th>
                  <th className="px-5 py-4">Payment</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Action</th>
                </tr>
              </thead>

              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan="9" className="text-center py-12 text-[#858779]">
                      Loading orders...
                    </td>
                  </tr>
                ) : filteredOrders.length > 0 ? (
                  filteredOrders.map((order) => {
                    const customerName =
                      `${order.first_name || ""} ${order.last_name || ""}`.trim();

                    const itemCount = (order.items || []).reduce(
                      (total, item) => total + Number(item.quantity || 0),
                      0
                    );

                    const discountAmount = Number(
                      order.discount_amount || 0
                    );

                    return (
                      <tr
                        key={order.id}
                        className="border-b border-[#deded3] hover:bg-[#faf9f4] transition"
                      >
                        <td className="px-5 py-4">
                          <p className="font-medium text-[#284333]">
                            {order.order_number}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-medium text-[#284333]">
                            {customerName}
                          </p>
                          <p className="text-xs text-[#858779] mt-1">
                            {order.email}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-[#526354]">
                          {formatDate(order.created_at)}
                        </td>

                        <td className="px-5 py-4 text-[#526354]">
                          {itemCount} items
                        </td>

                        <td className="px-5 py-4">
                          {order.discount_code && discountAmount > 0 ? (
                            <div>
                              <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#e8eddf] text-[#426653] text-xs font-semibold">
                                <FiTag size={11} />
                                {order.discount_code}
                              </span>
                              <p className="text-xs text-[#426653] mt-1">
                                -{formatCurrency(discountAmount)}
                              </p>
                            </div>
                          ) : (
                            <span className="text-xs text-[#858779]">
                              No promo
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-4 font-medium text-[#284333]">
                          {formatCurrency(order.total)}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`px-2 py-1 rounded text-xs ${getPaymentStyle(order.payment_status)}`}
                          >
                            {getStatusLabel(order.payment_status)}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`px-2 py-1 rounded text-xs ${getStatusStyle(order.order_status)}`}
                          >
                            {getStatusLabel(order.order_status)}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <button
                            type="button"
                            title="View order"
                            onClick={() => openOrderDetail(order)}
                            className="text-[#426653] hover:text-[#284333] font-medium"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="9" className="text-center py-12 text-[#858779]">
                      No orders found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* TABLE FOOTER */}
          <div className="px-5 py-4 text-xs text-[#858779]">
            Showing {isLoading ? "—" : filteredOrders.length} of{" "}
            {isLoading ? "—" : totalOrders} orders
          </div>
        </div>

        {/* ORDER DETAIL MODAL */}
        {selectedOrder && (
          <div
            className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3 sm:p-6"
            onClick={closeOrderDetail}
          >
            <div
              className="bg-[#fffefa] w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* MODAL HEADER */}
              <div className="sticky top-0 z-10 bg-[#fffefa] border-b border-[#deded3] px-5 sm:px-7 py-5 flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-[#858779]">Order details</p>
                  <h2 className="text-xl sm:text-2xl font-primary text-[#284333] mt-1 break-all">
                    {selectedOrder.order_number}
                  </h2>
                  <p className="text-xs text-[#858779] mt-2">
                    Placed on {formatDateTime(selectedOrder.created_at)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeOrderDetail}
                  aria-label="Close order details"
                  className="p-2 rounded hover:bg-[#f0f1e9] text-[#526354] transition"
                >
                  <FiX size={22} />
                </button>
              </div>

              <div className="p-5 sm:p-7 space-y-7">

                {/* ORDER STATUS */}
                <section>
                  <h3 className="text-sm font-semibold text-[#284333] mb-3">
                    Order status
                  </h3>

                  <div className="flex flex-wrap gap-2">
                    <span
                      className={`px-3 py-1.5 rounded text-xs ${getStatusStyle(selectedOrder.order_status)}`}
                    >
                      Order: {getStatusLabel(selectedOrder.order_status)}
                    </span>

                    <span
                      className={`px-3 py-1.5 rounded text-xs ${getPaymentStyle(selectedOrder.payment_status)}`}
                    >
                      Payment: {getStatusLabel(selectedOrder.payment_status)}
                    </span>

                    <span className="px-3 py-1.5 rounded text-xs bg-[#f0f1e9] text-[#526354]">
                      Shipping: {getStatusLabel(selectedOrder.shipping_status)}
                    </span>
                  </div>

                  {/* UPDATE STATUS CONTROL */}
                  <div className="mt-5 bg-[#f8f7f1] rounded p-4 space-y-3">
                    <label
                      htmlFor="order-status"
                      className="block text-xs font-medium text-[#526354]"
                    >
                      Change order status
                    </label>

                    <div className="flex flex-col sm:flex-row gap-3">
                      <select
                        id="order-status"
                        value={newOrderStatus}
                        onChange={(e) => {
                          setNewOrderStatus(e.target.value);
                          setStatusMessage("");
                          setStatusError("");
                        }}
                        disabled={isUpdatingStatus}
                        className="flex-1 border border-[#deded3] rounded px-3 py-3 text-sm bg-white text-[#284333] outline-none focus:border-[#426653] disabled:opacity-60"
                      >
                        {ORDER_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {getStatusLabel(status)}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={updateOrderStatus}
                        disabled={
                          isUpdatingStatus ||
                          newOrderStatus === selectedOrder.order_status
                        }
                        className="bg-[#284d3b] text-white px-6 py-3 rounded text-sm hover:bg-[#365b47] transition disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isUpdatingStatus ? "Updating..." : "Update Status"}
                      </button>
                    </div>

                    {statusMessage && (
                      <p className="text-xs text-green-700">
                        {statusMessage}
                      </p>
                    )}

                    {statusError && (
                      <p className="text-xs text-red-600">
                        {statusError}
                      </p>
                    )}
                  </div>
                </section>

                {/* CUSTOMER INFORMATION */}
                <section>
                  <div className="flex items-center gap-2 mb-4">
                    <FiUser className="text-[#426653]" />
                    <h3 className="text-sm font-semibold text-[#284333]">
                      Customer information
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#f8f7f1] rounded p-4">
                    <div>
                      <p className="text-xs text-[#858779]">Full name</p>
                      <p className="text-sm text-[#284333] mt-1 font-medium">
                        {`${selectedOrder.first_name || ""} ${selectedOrder.last_name || ""}`.trim() || "-"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-[#858779]">Email address</p>
                      <p className="text-sm text-[#284333] mt-1 break-all">
                        {selectedOrder.email || "-"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-[#858779]">Phone number</p>
                      <p className="text-sm text-[#284333] mt-1">
                        {selectedOrder.phone || "-"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-[#858779]">Order date</p>
                      <p className="text-sm text-[#284333] mt-1">
                        {formatDateTime(selectedOrder.created_at)}
                      </p>
                    </div>
                  </div>
                </section>

                {/* DELIVERY INFORMATION */}
                <section>
                  <div className="flex items-center gap-2 mb-4">
                    {selectedOrder.delivery_method === "pickup" ? (
                      <FiMapPin className="text-[#426653]" />
                    ) : (
                      <FiTruck className="text-[#426653]" />
                    )}

                    <h3 className="text-sm font-semibold text-[#284333]">
                      Delivery information
                    </h3>
                  </div>

                  <div className="bg-[#f8f7f1] rounded p-4 space-y-4">
                    <div>
                      <p className="text-xs text-[#858779]">Delivery method</p>
                      <p className="text-sm text-[#284333] font-medium mt-1">
                        {selectedOrder.delivery_method === "pickup"
                          ? "Studio Pickup"
                          : "Standard Delivery"}
                      </p>
                    </div>

                    {selectedOrder.delivery_method === "standard" ? (
                      <div>
                        <p className="text-xs text-[#858779]">
                          Shipping address
                        </p>
                        <p className="text-sm text-[#284333] mt-1 leading-6">
                          {[
                            selectedOrder.street_address,
                            selectedOrder.apartment,
                            selectedOrder.city,
                            selectedOrder.state,
                            selectedOrder.postal_code,
                            selectedOrder.country,
                          ]
                            .filter(Boolean)
                            .join(", ") || "No address provided"}
                        </p>
                      </div>
                    ) : (
                      <p className="text-sm text-[#526354]">
                        Customer will collect the order through studio pickup.
                      </p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#deded3]">
                      <div>
                        <p className="text-xs text-[#858779]">
                          Preferred dispatch date
                        </p>
                        <p className="text-sm text-[#284333] mt-1">
                          {formatDate(selectedOrder.preferred_dispatch_date)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-[#858779]">Need by date</p>
                        <p className="text-sm text-[#284333] mt-1">
                          {formatDate(selectedOrder.need_by_date)}
                        </p>
                      </div>
                    </div>
                  </div>
                </section>

                {/* ORDER ITEMS */}
                <section>
                  <div className="flex items-center gap-2 mb-4">
                    <FiShoppingBag className="text-[#426653]" />
                    <h3 className="text-sm font-semibold text-[#284333]">
                      Ordered products
                    </h3>
                  </div>

                  <div className="border border-[#deded3] rounded overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-[#f0f1e9] text-xs text-[#858779]">
                          <tr>
                            <th className="px-4 py-3">Product</th>
                            <th className="px-4 py-3">Price</th>
                            <th className="px-4 py-3">Quantity</th>
                            <th className="px-4 py-3 text-right">Subtotal</th>
                          </tr>
                        </thead>

                        <tbody>
                          {(selectedOrder.items || []).map((item, index) => (
                            <tr
                              key={item.id || `${item.product_id}-${index}`}
                              className="border-t border-[#deded3]"
                            >
                              <td className="px-4 py-4">
                                <p className="font-medium text-[#284333]">
                                  {item.product_name || "Product"}
                                </p>
                              </td>
                              <td className="px-4 py-4 text-[#526354]">
                                {formatCurrency(item.product_price)}
                              </td>
                              <td className="px-4 py-4 text-[#526354]">
                                {item.quantity}
                              </td>
                              <td className="px-4 py-4 text-right font-medium text-[#284333]">
                                {formatCurrency(item.subtotal)}
                              </td>
                            </tr>
                          ))}

                          {(!selectedOrder.items ||
                            selectedOrder.items.length === 0) && (
                            <tr>
                              <td
                                colSpan="4"
                                className="text-center py-6 text-[#858779]"
                              >
                                No product details available.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </section>

                {/* PAYMENT SUMMARY */}
                <section>
                  <h3 className="text-sm font-semibold text-[#284333] mb-4">
                    Payment summary
                  </h3>

                  <div className="bg-[#f8f7f1] rounded p-4 space-y-3">
                    <div className="flex justify-between gap-4 text-sm">
                      <span className="text-[#858779]">Subtotal</span>
                      <span className="text-[#284333]">
                        {formatCurrency(selectedOrder.subtotal)}
                      </span>
                    </div>

                    <div className="flex justify-between gap-4 text-sm">
                      <span className="text-[#858779]">Shipping fee</span>
                      <span className="text-[#284333]">
                        {formatCurrency(selectedOrder.shipping_fee)}
                      </span>
                    </div>

                    {/* DISCOUNT INFORMATION */}
                    {hasSelectedDiscount && (
                      <>
                        <div className="border-t border-[#deded3] pt-3 flex justify-between gap-4 text-sm">
                          <div>
                            <span className="text-[#858779]">
                              Promo discount
                            </span>

                            {selectedOrder.discount_code && (
                              <p className="flex items-center gap-1 text-xs text-[#426653] mt-1 font-medium">
                                <FiTag size={12} />
                                {selectedOrder.discount_code}
                              </p>
                            )}
                          </div>

                          <span className="font-medium text-[#426653]">
                            -{formatCurrency(selectedDiscountAmount)}
                          </span>
                        </div>
                      </>
                    )}

                    {!hasSelectedDiscount && (
                      <div className="flex justify-between gap-4 text-sm">
                        <span className="text-[#858779]">Promo discount</span>
                        <span className="text-[#858779]">
                          {formatCurrency(0)}
                        </span>
                      </div>
                    )}

                    <div className="border-t border-[#deded3] pt-3 flex justify-between gap-4">
                      <span className="font-semibold text-[#284333]">
                        Total
                      </span>
                      <span className="font-semibold text-lg text-[#284333]">
                        {formatCurrency(selectedOrder.total)}
                      </span>
                    </div>

                    <p className="text-xs text-[#858779]">
                      Currency: {selectedOrder.currency || "IDR"}
                    </p>
                  </div>
                </section>

                {/* GIFT INFORMATION */}
                {isGiftOrder && (
                  <section>
                    <div className="flex items-center gap-2 mb-3">
                      <FiGift className="text-[#426653]" />
                      <h3 className="text-sm font-semibold text-[#284333]">
                        Gift information
                      </h3>
                    </div>

                    <div className="bg-[#f8f7f1] rounded p-4">
                      <p className="text-xs text-[#858779]">Gift note</p>
                      <p className="text-sm text-[#284333] mt-2 whitespace-pre-wrap">
                        {selectedOrder.gift_note || "No gift note provided."}
                      </p>
                    </div>
                  </section>
                )}

                {/* ORDER NOTES */}
                {selectedOrder.order_notes && (
                  <section>
                    <div className="flex items-center gap-2 mb-3">
                      <FiFileText className="text-[#426653]" />
                      <h3 className="text-sm font-semibold text-[#284333]">
                        Order notes
                      </h3>
                    </div>

                    <div className="bg-[#f8f7f1] rounded p-4">
                      <p className="text-sm text-[#526354] whitespace-pre-wrap leading-6">
                        {selectedOrder.order_notes}
                      </p>
                    </div>
                  </section>
                )}
              </div>

              {/* MODAL FOOTER */}
              <div className="sticky bottom-0 bg-[#fffefa] border-t border-[#deded3] px-5 sm:px-7 py-4 flex justify-end">
                <button
                  type="button"
                  onClick={closeOrderDetail}
                  className="bg-[#284d3b] text-white px-6 py-3 rounded text-sm hover:bg-[#365b47] transition"
                >
                  Close details
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}