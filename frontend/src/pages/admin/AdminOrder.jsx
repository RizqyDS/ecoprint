import { useMemo, useState } from "react";
import {
  FiShoppingBag,
  FiClock,
  FiPackage,
  FiCheckCircle,
  FiSearch,
  FiDownload,
  FiArrowUpRight,
} from "react-icons/fi";

import AdminLayout from "../../components/admin/AdminLayout";

// SAMPLE ORDER DATA
const ordersData = [
  {
    id: "ARK-1001",
    customer: "Sarah Anderson",
    email: "sarah.anderson@email.com",
    date: "2026-12-01",
    items: 2,
    total: 125,
    payment: "Bank Transfer",
    status: "completed",
  },
  {
    id: "ARK-1002",
    customer: "Emily Parker",
    email: "emily.parker@email.com",
    date: "2026-12-02",
    items: 1,
    total: 85,
    payment: "Credit Card",
    status: "pending",
  },
  {
    id: "ARK-1003",
    customer: "Olivia Martin",
    email: "olivia.martin@email.com",
    date: "2026-12-02",
    items: 3,
    total: 210,
    payment: "Bank Transfer",
    status: "processing",
  },
  {
    id: "ARK-1004",
    customer: "Sophia Williams",
    email: "sophia.w@email.com",
    date: "2026-12-03",
    items: 1,
    total: 42,
    payment: "E-Wallet",
    status: "shipped",
  },
  {
    id: "ARK-1005",
    customer: "Isabella Brown",
    email: "isabella.b@email.com",
    date: "2026-12-03",
    items: 2,
    total: 95,
    payment: "Credit Card",
    status: "processing",
  },
  {
    id: "ARK-1006",
    customer: "Charlotte Davis",
    email: "charlotte.d@email.com",
    date: "2026-11-30",
    items: 1,
    total: 51,
    payment: "Bank Transfer",
    status: "cancelled",
  },
  {
    id: "ARK-1007",
    customer: "Amelia Wilson",
    email: "amelia.w@email.com",
    date: "2026-11-29",
    items: 2,
    total: 145,
    payment: "E-Wallet",
    status: "completed",
  },
];

export default function AdminOrder() {
  const [orders] = useState(ordersData);

  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");

  // ORDER STATISTICS
  const totalOrders = orders.length;

  const pendingOrders = orders.filter(
    (order) => order.status === "pending"
  ).length;

  const processingOrders = orders.filter(
    (order) => order.status === "processing"
  ).length;

  const completedOrders = orders.filter(
    (order) => order.status === "completed"
  ).length;

  const totalRevenue = orders
    .filter((order) => order.status === "completed")
    .reduce((total, order) => total + order.total, 0);

  // STATUS LABEL
  const getStatusStyle = (status) => {
    const styles = {
      pending: "bg-[#f7ecd5] text-[#a56a1c]",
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
      processing: "Processing",
      shipped: "Shipped",
      completed: "Completed",
      cancelled: "Cancelled",
    };

    return labels[status] || status;
  };

  // FILTER ORDERS
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const searchValue = search.toLowerCase();

      const matchSearch =
        order.id.toLowerCase().includes(searchValue) ||
        order.customer.toLowerCase().includes(searchValue) ||
        order.email.toLowerCase().includes(searchValue);

      const matchTab =
        activeTab === "all" || order.status === activeTab;

      const matchPayment =
        paymentFilter === "all" ||
        order.payment === paymentFilter;

      return matchSearch && matchTab && matchPayment;
    });
  }, [orders, search, activeTab, paymentFilter]);

  // EXPORT CSV
  const exportOrders = () => {
    const headers = [
      "Order ID",
      "Customer",
      "Email",
      "Date",
      "Items",
      "Total",
      "Payment",
      "Status",
    ];

    const rows = filteredOrders.map((order) => [
      order.id,
      order.customer,
      order.email,
      order.date,
      order.items,
      order.total,
      order.payment,
      order.status,
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) =>
            `"${String(value ?? "").replace(/"/g, '""')}"`
          )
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

  const formatDate = (date) => {
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">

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

          <button
            type="button"
            onClick={exportOrders}
            className="flex items-center justify-center gap-2 bg-[#284d3b] text-white px-5 py-3 rounded text-sm hover:bg-[#365b47] transition"
          >
            <FiDownload size={16} />
            Export orders
          </button>
        </div>

        {/* STATISTICS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

          {[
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
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="bg-[#fffefa] border border-[#deded3] rounded p-5"
              >
                <div className="flex justify-between items-center">
                  <p className="text-xs text-[#858779]">
                    {item.label}
                  </p>

                  <Icon size={19} className="text-[#426653]" />
                </div>

                <h2 className="text-3xl text-[#284333] mt-3">
                  {item.value}
                </h2>

                <p className="text-xs text-[#858779] mt-2">
                  {item.note}
                </p>
              </div>
            );
          })}

        </div>

        {/* REVENUE SUMMARY */}
        <div className="bg-[#284d3b] text-white rounded p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-sm text-[#d6e1d6]">
              Revenue from completed orders
            </p>

            <h2 className="text-3xl mt-2">
              {formatCurrency(totalRevenue)}
            </h2>
          </div>

          <div className="flex items-center gap-2 text-sm text-[#d6e1d6]">
            <FiArrowUpRight size={18} />
            <span>{completedOrders} completed orders</span>
          </div>
        </div>

        {/* ORDERS TABLE */}
        <div className="bg-[#fffefa] border border-[#deded3] rounded overflow-hidden">

          {/* TABS */}
          <div className="px-5 pt-5">
            <div className="flex gap-6 border-b border-[#deded3] text-sm overflow-x-auto">

              {[
                { label: "All orders", value: "all", count: totalOrders },
                { label: "Pending", value: "pending", count: pendingOrders },
                { label: "Processing", value: "processing", count: processingOrders },
                {
                  label: "Shipped",
                  value: "shipped",
                  count: orders.filter((order) => order.status === "shipped").length,
                },
                { label: "Completed", value: "completed", count: completedOrders },
                {
                  label: "Cancelled",
                  value: "cancelled",
                  count: orders.filter((order) => order.status === "cancelled").length,
                },
              ].map((tab) => (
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
                placeholder="Search order ID or customer..."
                className="bg-transparent text-sm outline-none w-full"
              />
            </div>

            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="border border-[#deded3] rounded px-3 py-2 text-sm bg-white outline-none"
            >
              <option value="all">All payment methods</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Credit Card">Credit Card</option>
              <option value="E-Wallet">E-Wallet</option>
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
                  <th className="px-5 py-4">Total</th>
                  <th className="px-5 py-4">Payment</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="border-b border-[#deded3] hover:bg-[#faf9f4] transition"
                  >
                    <td className="px-5 py-4">
                      <p className="font-medium text-[#284333]">
                        {order.id}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-[#284333]">
                        {order.customer}
                      </p>

                      <p className="text-xs text-[#858779] mt-1">
                        {order.email}
                      </p>
                    </td>

                    <td className="px-5 py-4 text-[#526354]">
                      {formatDate(order.date)}
                    </td>

                    <td className="px-5 py-4 text-[#526354]">
                      {order.items} items
                    </td>

                    <td className="px-5 py-4 font-medium text-[#284333]">
                      {formatCurrency(order.total)}
                    </td>

                    <td className="px-5 py-4 text-[#526354]">
                      {order.payment}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`px-2 py-1 rounded text-xs ${getStatusStyle(order.status)}`}
                      >
                        {getStatusLabel(order.status)}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <button
                        type="button"
                        title="View order"
                        className="text-[#426653] hover:text-[#284333] font-medium"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}

                {filteredOrders.length === 0 && (
                  <tr>
                    <td
                      colSpan="8"
                      className="text-center py-12 text-[#858779]"
                    >
                      No orders found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* TABLE FOOTER */}
          <div className="px-5 py-4 text-xs text-[#858779]">
            Showing {filteredOrders.length} of {totalOrders} orders
          </div>

        </div>

      </div>
    </AdminLayout>
  );
}