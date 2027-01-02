import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";

import {
  FiDollarSign,
  FiShoppingBag,
  FiUsers,
  FiPackage,
  FiArrowRight,
  FiRefreshCw,
  FiClock,
  FiTrendingUp,
  FiAlertCircle,
  FiCheckCircle,
  FiXCircle,
} from "react-icons/fi";

import AdminLayout from "../../components/admin/AdminLayout";

import ChatSocketTest from "../../components/ChatSocketTest";

import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
} from "chart.js";

import { Doughnut, Line } from "react-chartjs-2";

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
);

const API_URL = "http://localhost:5001/api";

// ==========================================
// HELPERS
// ==========================================

const formatCurrency = (amount) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const formatNumber = (number) =>
  new Intl.NumberFormat("id-ID").format(Number(number) || 0);

const formatDate = (date) => {
  if (!date) return "-";

  return new Date(date).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getMonthKey = (date) => {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return null;

  return `${parsedDate.getFullYear()}-${String(
    parsedDate.getMonth() + 1,
  ).padStart(2, "0")}`;
};

const getMonthLabels = () => {
  const months = [];
  const now = new Date();

  for (let i = 11; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);

    months.push({
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
        2,
        "0",
      )}`,
      label: date.toLocaleDateString("id-ID", {
        month: "short",
        year: "2-digit",
      }),
    });
  }

  return months;
};

const isPaidOrder = (order) =>
  String(order.payment_status || "").toLowerCase() === "paid";

const getCustomerName = (order) =>
  `${order.first_name || ""} ${order.last_name || ""}`.trim() ||
  order.email ||
  "Guest Customer";

const getStatusStyle = (status) => {
  const styles = {
    pending: "bg-[#f7ecd5] text-[#a56a1c]",
    confirmed: "bg-blue-100 text-blue-700",
    processing: "bg-indigo-100 text-indigo-700",
    shipped: "bg-purple-100 text-purple-700",
    completed: "bg-[#e8eddf] text-[#426653]",
    cancelled: "bg-red-100 text-red-700",
  };

  return styles[status] || "bg-gray-100 text-gray-600";
};

const getStatusLabel = (status) => {
  if (!status) return "-";

  return status.charAt(0).toUpperCase() + status.slice(1);
};

// ==========================================
// CHART DEFAULTS
// ==========================================

const chartFontColor = "#858779";

const lineChartOptions = {
  responsive: true,
  maintainAspectRatio: false,

  interaction: {
    intersect: false,
    mode: "index",
  },

  plugins: {
    legend: {
      display: true,
      position: "bottom",
      labels: {
        usePointStyle: true,
        pointStyle: "circle",
        padding: 18,
        color: "#526354",
        font: {
          size: 11,
        },
      },
    },

    tooltip: {
      backgroundColor: "#284d3b",
      titleColor: "#fffefa",
      bodyColor: "#fffefa",
      padding: 12,
      cornerRadius: 8,
    },
  },

  scales: {
    x: {
      grid: {
        display: false,
      },
      border: {
        display: false,
      },
      ticks: {
        color: chartFontColor,
        font: {
          size: 10,
        },
      },
    },

    y: {
      beginAtZero: true,
      border: {
        display: false,
      },
      grid: {
        color: "#e9e9e1",
      },
      ticks: {
        color: chartFontColor,
        font: {
          size: 10,
        },
      },
    },
  },
};

const doughnutChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: "72%",

  plugins: {
    legend: {
      display: false,
    },

    tooltip: {
      backgroundColor: "#284d3b",
      titleColor: "#fffefa",
      bodyColor: "#fffefa",
      padding: 12,
    },
  },
};

// ==========================================
// DASHBOARD
// ==========================================

export default function Dashboard() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [inventory, setInventory] = useState(null);
  const [customerStats, setCustomerStats] = useState(null);
  const [customerAnalytics, setCustomerAnalytics] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchTimerRef = useRef(null);

  // ==========================================
  // FETCH DASHBOARD DATA
  // ==========================================

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("arkaz-token");

      if (!token) {
        throw new Error("Authentication token not found. Please log in again.");
      }

      const headers = {
        Authorization: `Bearer ${token}`,
      };

      const endpoints = [
        `${API_URL}/orders/admin/all`,
        `${API_URL}/products/admin/all`,
        `${API_URL}/products/admin/inventory-overview`,
        `${API_URL}/customers/stats`,
        `${API_URL}/customers/analytics?months=12`,
      ];

      const responses = await Promise.all(
        endpoints.map((url) =>
          fetch(url, {
            method: "GET",
            headers,
          }),
        ),
      );

      const results = await Promise.all(
        responses.map(async (response) => {
          const data = await response.json();

          if (!response.ok || data.success === false) {
            throw new Error(data.message || "Failed to load dashboard data.");
          }

          return data;
        }),
      );

      const [
        ordersResponse,
        productsResponse,
        inventoryResponse,
        customerStatsResponse,
        customerAnalyticsResponse,
      ] = results;

      setOrders(
        Array.isArray(ordersResponse.orders) ? ordersResponse.orders : [],
      );

      setProducts(
        Array.isArray(productsResponse.products)
          ? productsResponse.products
          : [],
      );

      setInventory(inventoryResponse.summary || null);

      setCustomerStats(customerStatsResponse.stats || null);

      setCustomerAnalytics(customerAnalyticsResponse.analytics || null);
    } catch (err) {
      console.error("Dashboard fetch error:", err);
      setError(err.message || "Failed to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTimerRef.current = setTimeout(() => {
      fetchDashboardData();
    }, 0);

    return () => {
      if (fetchTimerRef.current) {
        clearTimeout(fetchTimerRef.current);
      }
    };
  }, [fetchDashboardData]);

  // ==========================================
  // ORDER STATISTICS
  // ==========================================

  const orderStats = useMemo(() => {
    const total = orders.length;

    const pending = orders.filter(
      (order) => order.order_status === "pending",
    ).length;

    const confirmed = orders.filter(
      (order) => order.order_status === "confirmed",
    ).length;

    const processing = orders.filter(
      (order) => order.order_status === "processing",
    ).length;

    const shipped = orders.filter(
      (order) => order.order_status === "shipped",
    ).length;

    const completed = orders.filter(
      (order) => order.order_status === "completed",
    ).length;

    const cancelled = orders.filter(
      (order) => order.order_status === "cancelled",
    ).length;

    const paidOrders = orders.filter(isPaidOrder);

    const paidRevenue = paidOrders.reduce(
      (sum, order) => sum + Number(order.total || 0),
      0,
    );

    const unpaidOrders = orders.filter(
      (order) => String(order.payment_status || "").toLowerCase() === "unpaid",
    ).length;

    const unpaidRevenue = orders
      .filter(
        (order) =>
          String(order.payment_status || "").toLowerCase() === "unpaid",
      )
      .reduce((sum, order) => sum + Number(order.total || 0), 0);

    const averageOrderValue =
      paidOrders.length > 0 ? paidRevenue / paidOrders.length : 0;

    return {
      total,
      pending,
      confirmed,
      processing,
      shipped,
      completed,
      cancelled,
      paidOrders: paidOrders.length,
      paidRevenue,
      unpaidOrders,
      unpaidRevenue,
      averageOrderValue,
    };
  }, [orders]);

  // ==========================================
  // MONTHLY SALES AND ORDER ANALYTICS
  // ==========================================

  const monthlyAnalytics = useMemo(() => {
    const months = getMonthLabels();

    const revenueMap = {};
    const ordersMap = {};

    months.forEach((month) => {
      revenueMap[month.key] = 0;
      ordersMap[month.key] = 0;
    });

    orders.forEach((order) => {
      const key = getMonthKey(order.created_at);

      if (!key || !(key in ordersMap)) return;

      ordersMap[key] += 1;

      if (isPaidOrder(order)) {
        revenueMap[key] += Number(order.total || 0);
      }
    });

    return {
      labels: months.map((month) => month.label),
      revenue: months.map((month) => revenueMap[month.key]),
      orderCounts: months.map((month) => ordersMap[month.key]),
    };
  }, [orders]);

  const salesChartData = useMemo(
    () => ({
      labels: monthlyAnalytics.labels,

      datasets: [
        {
          label: "Revenue",
          data: monthlyAnalytics.revenue,
          borderColor: "#426653",
          backgroundColor: "rgba(66, 102, 83, 0.12)",
          borderWidth: 2.5,
          fill: true,
          tension: 0.4,
          pointRadius: 3,
          pointHoverRadius: 6,
          pointBackgroundColor: "#426653",
          pointBorderColor: "#fffefa",
          pointBorderWidth: 2,
          yAxisID: "y",
        },
      ],
    }),
    [monthlyAnalytics],
  );

  const orderTrendChartData = useMemo(
    () => ({
      labels: monthlyAnalytics.labels,

      datasets: [
        {
          label: "Orders",
          data: monthlyAnalytics.orderCounts,
          borderColor: "#c08b4b",
          backgroundColor: "rgba(192, 139, 75, 0.12)",
          borderWidth: 2.5,
          fill: true,
          tension: 0.4,
          pointRadius: 3,
          pointHoverRadius: 6,
          pointBackgroundColor: "#c08b4b",
          pointBorderColor: "#fffefa",
          pointBorderWidth: 2,
        },
      ],
    }),
    [monthlyAnalytics],
  );

  const revenueChartOptions = useMemo(
    () => ({
      ...lineChartOptions,

      plugins: {
        ...lineChartOptions.plugins,

        tooltip: {
          ...lineChartOptions.plugins.tooltip,

          callbacks: {
            label: (context) => ` Revenue: ${formatCurrency(context.raw)}`,
          },
        },
      },

      scales: {
        ...lineChartOptions.scales,

        y: {
          ...lineChartOptions.scales.y,

          ticks: {
            ...lineChartOptions.scales.y.ticks,

            callback: (value) => {
              if (value >= 1000000) {
                return `Rp${(value / 1000000).toFixed(1)} jt`;
              }

              if (value >= 1000) {
                return `Rp${(value / 1000).toFixed(0)} rb`;
              }

              return `Rp${value}`;
            },
          },
        },
      },
    }),
    [],
  );

  // ==========================================
  // ORDER STATUS CHART
  // ==========================================

  const orderStatusData = useMemo(
    () => ({
      labels: [
        "Pending",
        "Confirmed",
        "Processing",
        "Shipped",
        "Completed",
        "Cancelled",
      ],

      datasets: [
        {
          data: [
            orderStats.pending,
            orderStats.confirmed,
            orderStats.processing,
            orderStats.shipped,
            orderStats.completed,
            orderStats.cancelled,
          ],

          backgroundColor: [
            "#D6A65D",
            "#6D91B8",
            "#8298C5",
            "#9C82B8",
            "#426653",
            "#C97970",
          ],

          borderWidth: 0,
          hoverOffset: 5,
        },
      ],
    }),
    [orderStats],
  );

  // ==========================================
  // INVENTORY CHART
  // ==========================================

  const inventoryStats = useMemo(() => {
    const activeProducts = products.filter(
      (product) => product.is_active === true,
    );

    const inStock = activeProducts.filter(
      (product) => Number(product.stock || 0) > 5,
    ).length;

    const lowStock = activeProducts.filter(
      (product) =>
        Number(product.stock || 0) > 0 && Number(product.stock || 0) <= 5,
    ).length;

    const outOfStock = activeProducts.filter(
      (product) => Number(product.stock || 0) === 0,
    ).length;

    return {
      inStock,
      lowStock,
      outOfStock,
      totalProducts: Number(inventory?.total_products) || activeProducts.length,
      totalStock: Number(inventory?.total_stock) || 0,
      lowStockCount: Number(inventory?.low_stock) || 0,
      outOfStockCount: Number(inventory?.out_of_stock) || 0,
    };
  }, [products, inventory]);

  const inventoryChartData = useMemo(
    () => ({
      labels: ["In Stock", "Low Stock", "Out of Stock"],

      datasets: [
        {
          data: [
            inventoryStats.inStock,
            inventoryStats.lowStock,
            inventoryStats.outOfStock,
          ],

          backgroundColor: ["#426653", "#D6A65D", "#C97970"],

          borderWidth: 0,
          hoverOffset: 5,
        },
      ],
    }),
    [inventoryStats],
  );

  // ==========================================
  // CUSTOMER ANALYTICS
  // ==========================================

  const customerGrowthData = useMemo(() => {
    const growth = customerAnalytics?.monthly_growth || [];

    return {
      labels: growth.map((item) => item.label),

      datasets: [
        {
          label: "New Customers",
          data: growth.map((item) => Number(item.total_customers || 0)),

          borderColor: "#78966c",
          backgroundColor: "rgba(120, 150, 108, 0.12)",
          borderWidth: 2.5,
          fill: true,
          tension: 0.4,
          pointRadius: 3,
          pointHoverRadius: 6,
          pointBackgroundColor: "#78966c",
          pointBorderColor: "#fffefa",
          pointBorderWidth: 2,
        },
      ],
    };
  }, [customerAnalytics]);

  // ==========================================
  // TOP SELLING PRODUCTS
  // ==========================================

  const topProducts = useMemo(() => {
    const productMap = new Map();

    const eligibleOrders = orders.filter(
      (order) =>
        !["pending", "cancelled"].includes(
          String(order.order_status || "").toLowerCase(),
        ),
    );

    eligibleOrders.forEach((order) => {
      const items = Array.isArray(order.items) ? order.items : [];

      items.forEach((item) => {
        const key = String(item.product_id || item.product_name);

        const current = productMap.get(key) || {
          id: item.product_id || key,
          name: item.product_name || "Unknown Product",
          sold: 0,
          revenue: 0,
        };

        current.sold += Number(item.quantity || 0);
        current.revenue += Number(item.subtotal || 0);

        productMap.set(key, current);
      });
    });

    return Array.from(productMap.values())
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 5)
      .map((item) => {
        const product = products.find(
          (product) => String(product.id) === String(item.id),
        );

        return {
          ...item,
          image: product?.image_url || product?.image_gallery?.[0]?.url || null,
        };
      });
  }, [orders, products]);

  // ==========================================
  // RECENT ORDERS
  // ==========================================

  const recentOrders = useMemo(
    () =>
      [...orders]
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .slice(0, 5),
    [orders],
  );

  // ==========================================
  // MONTHLY REVENUE SUMMARY
  // ==========================================

  const currentMonthRevenue = useMemo(() => {
    const now = new Date();

    return orders
      .filter((order) => {
        const date = new Date(order.created_at);

        return (
          isPaidOrder(order) &&
          date.getMonth() === now.getMonth() &&
          date.getFullYear() === now.getFullYear()
        );
      })
      .reduce((sum, order) => sum + Number(order.total || 0), 0);
  }, [orders]);

  const currentMonthOrders = useMemo(() => {
    const now = new Date();

    return orders.filter((order) => {
      const date = new Date(order.created_at);

      return (
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear()
      );
    }).length;
  }, [orders]);

  // ==========================================
  // STATISTIC CARDS
  // ==========================================

  const statCards = [
    {
      label: "Paid Revenue",
      value: formatCurrency(orderStats.paidRevenue),
      note: `${formatNumber(orderStats.paidOrders)} paid orders`,
      icon: FiDollarSign,
      color: "bg-[#e8eddf]",
      iconColor: "text-[#426653]",
    },
    {
      label: "Total Orders",
      value: formatNumber(orderStats.total),
      note: `${orderStats.pending} awaiting confirmation`,
      icon: FiShoppingBag,
      color: "bg-[#f7ecd5]",
      iconColor: "text-[#a56a1c]",
    },
    {
      label: "Total Customers",
      value: formatNumber(customerStats?.total_customers),
      note: `${formatNumber(customerStats?.active_customers)} active customers`,
      icon: FiUsers,
      color: "bg-[#e6edf3]",
      iconColor: "text-[#547b9d]",
    },
    {
      label: "Active Products",
      value: formatNumber(inventoryStats.totalProducts),
      note: `${inventoryStats.totalStock} units in stock`,
      icon: FiPackage,
      color: "bg-[#eee8f2]",
      iconColor: "text-[#82689b]",
    },
    {
      label: "Pending Orders",
      value: formatNumber(orderStats.pending),
      note: `${formatNumber(orderStats.unpaidOrders)} unpaid orders`,
      icon: FiClock,
      color: "bg-[#f7ecd5]",
      iconColor: "text-[#a56a1c]",
    },
    {
      label: "Average Order Value",
      value: formatCurrency(orderStats.averageOrderValue),
      note: "Average of paid orders",
      icon: FiTrendingUp,
      color: "bg-[#e8eddf]",
      iconColor: "text-[#426653]",
    },
  ];

  // ==========================================
  // LOADING STATE
  // ==========================================

  if (loading) {
    return (
      <AdminLayout>
        <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
          <div className="w-10 h-10 border-4 border-[#deded3] border-t-[#426653] rounded-full animate-spin" />

          <p className="text-sm text-[#858779]">Loading dashboard data...</p>
        </div>
      </AdminLayout>
    );
  }

  // ==========================================
  // ERROR STATE
  // ==========================================

  if (error) {
    return (
      <AdminLayout>
        <div className="min-h-[60vh] flex flex-col items-center justify-center text-center gap-4">
          <div className="w-14 h-14 rounded-full bg-red-100 flex items-center justify-center">
            <FiAlertCircle className="text-red-600" size={26} />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-[#284333]">
              Unable to load dashboard
            </h2>

            <p className="text-sm text-[#858779] mt-2 max-w-md">{error}</p>
          </div>

          <button
            type="button"
            onClick={fetchDashboardData}
            className="flex items-center gap-2 bg-[#284d3b] text-white px-5 py-3 rounded text-sm hover:bg-[#365b47] transition"
          >
            <FiRefreshCw size={15} />
            Try again
          </button>
        </div>
      </AdminLayout>
    );
  }

  // ==========================================
  // MAIN DASHBOARD
  // ==========================================

  return (
    <AdminLayout>
      <ChatSocketTest />
      <div className="space-y-6">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl lg:text-4xl font-primary text-[#284333]">
              Welcome back, Admin
            </h1>

            <p className="text-sm text-[#858779] mt-2">
              Here's what's happening with your store today.
            </p>

            <p className="text-xs text-[#a0a091] mt-1">
              Last updated: {new Date().toLocaleString("id-ID")}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={fetchDashboardData}
              className="flex items-center justify-center gap-2 border border-[#deded3] bg-[#fffefa] text-[#426653] px-4 py-3 rounded text-sm hover:bg-[#f6f5ef] transition"
            >
              <FiRefreshCw size={15} />
              Refresh
            </button>

            <Link
              to="/admin/products"
              className="bg-[#284d3b] text-white px-5 py-3 rounded text-sm hover:bg-[#365b47] transition text-center"
            >
              Manage products
            </Link>
          </div>
        </div>

        {/* STATISTICS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {statCards.map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="bg-[#fffefa] border border-[#deded3] rounded-lg p-5 hover:shadow-sm transition"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs text-[#858779]">{item.label}</p>

                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center ${item.color}`}
                  >
                    <Icon size={19} className={item.iconColor} />
                  </div>
                </div>

                <h2 className="text-xl sm:text-2xl font-semibold text-[#284333] mt-4 break-words">
                  {item.value}
                </h2>

                <p className="text-xs text-[#858779] mt-2">{item.note}</p>
              </div>
            );
          })}
        </div>

        {/* MONTHLY PERFORMANCE */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {/* REVENUE CHART */}
          <div className="bg-[#fffefa] border border-[#deded3] rounded-lg p-5">
            <div className="flex items-start justify-between gap-3 mb-6">
              <div>
                <h2 className="font-semibold text-[#284333]">
                  Revenue Overview
                </h2>

                <p className="text-xs text-[#858779] mt-1">
                  Monthly paid revenue for the last 12 months
                </p>
              </div>

              <div className="p-2 rounded-lg bg-[#e8eddf]">
                <FiDollarSign className="text-[#426653]" size={18} />
              </div>
            </div>

            <div className="w-full h-64">
              <Line data={salesChartData} options={revenueChartOptions} />
            </div>

            <div className="grid grid-cols-2 gap-4 mt-5 pt-4 border-t border-[#deded3]">
              <div>
                <p className="text-xs text-[#858779]">This month revenue</p>

                <p className="text-lg font-semibold text-[#284333] mt-1">
                  {formatCurrency(currentMonthRevenue)}
                </p>
              </div>

              <div>
                <p className="text-xs text-[#858779]">Total paid revenue</p>

                <p className="text-lg font-semibold text-[#426653] mt-1">
                  {formatCurrency(orderStats.paidRevenue)}
                </p>
              </div>
            </div>
          </div>

          {/* ORDER TREND */}
          <div className="bg-[#fffefa] border border-[#deded3] rounded-lg p-5">
            <div className="flex items-start justify-between gap-3 mb-6">
              <div>
                <h2 className="font-semibold text-[#284333]">Order Trends</h2>

                <p className="text-xs text-[#858779] mt-1">
                  Monthly order volume for the last 12 months
                </p>
              </div>

              <div className="p-2 rounded-lg bg-[#f7ecd5]">
                <FiShoppingBag className="text-[#a56a1c]" size={18} />
              </div>
            </div>

            <div className="w-full h-64">
              <Line data={orderTrendChartData} options={lineChartOptions} />
            </div>

            <div className="grid grid-cols-2 gap-4 mt-5 pt-4 border-t border-[#deded3]">
              <div>
                <p className="text-xs text-[#858779]">Orders this month</p>

                <p className="text-lg font-semibold text-[#284333] mt-1">
                  {formatNumber(currentMonthOrders)}
                </p>
              </div>

              <div>
                <p className="text-xs text-[#858779]">All time orders</p>

                <p className="text-lg font-semibold text-[#426653] mt-1">
                  {formatNumber(orderStats.total)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* ORDER AND INVENTORY ANALYTICS */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {/* ORDER STATUS */}
          <div className="bg-[#fffefa] border border-[#deded3] rounded-lg p-5">
            <div className="mb-5">
              <h2 className="font-semibold text-[#284333]">Order Analytics</h2>

              <p className="text-xs text-[#858779] mt-1">
                Distribution of order statuses
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-center">
              <div className="relative h-52 flex items-center justify-center">
                <div className="w-52 h-52">
                  <Doughnut
                    data={orderStatusData}
                    options={doughnutChartOptions}
                  />
                </div>

                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-3xl font-semibold text-[#284333]">
                    {formatNumber(orderStats.total)}
                  </span>

                  <span className="text-xs text-[#858779]">Total Orders</span>
                </div>
              </div>

              <div className="space-y-3">
                {[
                  {
                    label: "Pending",
                    value: orderStats.pending,
                    color: "#D6A65D",
                  },
                  {
                    label: "Confirmed",
                    value: orderStats.confirmed,
                    color: "#6D91B8",
                  },
                  {
                    label: "Processing",
                    value: orderStats.processing,
                    color: "#8298C5",
                  },
                  {
                    label: "Shipped",
                    value: orderStats.shipped,
                    color: "#9C82B8",
                  },
                  {
                    label: "Completed",
                    value: orderStats.completed,
                    color: "#426653",
                  },
                  {
                    label: "Cancelled",
                    value: orderStats.cancelled,
                    color: "#C97970",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />

                      <span className="text-sm text-[#526354]">
                        {item.label}
                      </span>
                    </div>

                    <span className="text-sm font-medium text-[#284333]">
                      {formatNumber(item.value)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <Link
              to="/admin/orders"
              className="flex items-center justify-between text-sm text-[#426653] mt-5 pt-4 border-t border-[#deded3] hover:text-[#284333]"
            >
              View all orders
              <FiArrowRight size={16} />
            </Link>
          </div>

          {/* INVENTORY */}
          <div className="bg-[#fffefa] border border-[#deded3] rounded-lg p-5">
            <div className="mb-5">
              <h2 className="font-semibold text-[#284333]">
                Inventory Overview
              </h2>

              <p className="text-xs text-[#858779] mt-1">
                Active product stock distribution
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-center">
              <div className="relative h-52 flex items-center justify-center">
                <div className="w-52 h-52">
                  <Doughnut
                    data={inventoryChartData}
                    options={doughnutChartOptions}
                  />
                </div>

                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-3xl font-semibold text-[#284333]">
                    {formatNumber(inventoryStats.totalProducts)}
                  </span>

                  <span className="text-xs text-[#858779]">
                    Active Products
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                {[
                  {
                    label: "In Stock",
                    value: inventoryStats.inStock,
                    color: "#426653",
                  },
                  {
                    label: "Low Stock",
                    value: inventoryStats.lowStock,
                    color: "#D6A65D",
                  },
                  {
                    label: "Out of Stock",
                    value: inventoryStats.outOfStock,
                    color: "#C97970",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />

                      <span className="text-sm text-[#526354]">
                        {item.label}
                      </span>
                    </div>

                    <span className="text-sm font-medium text-[#284333]">
                      {formatNumber(item.value)}
                    </span>
                  </div>
                ))}

                <div className="pt-3 mt-3 border-t border-[#deded3]">
                  <p className="text-xs text-[#858779]">Total stock units</p>

                  <p className="text-xl font-semibold text-[#284333] mt-1">
                    {formatNumber(inventoryStats.totalStock)}
                  </p>
                </div>
              </div>
            </div>

            <Link
              to="/admin/inventory-overview"
              className="flex items-center justify-between text-sm text-[#426653] mt-5 pt-4 border-t border-[#deded3] hover:text-[#284333]"
            >
              Manage inventory
              <FiArrowRight size={16} />
            </Link>
          </div>
        </div>

        {/* CUSTOMER ANALYTICS */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {/* CUSTOMER GROWTH */}
          <div className="xl:col-span-2 bg-[#fffefa] border border-[#deded3] rounded-lg p-5">
            <div className="flex items-start justify-between gap-3 mb-6">
              <div>
                <h2 className="font-semibold text-[#284333]">
                  Customer Growth
                </h2>

                <p className="text-xs text-[#858779] mt-1">
                  New registered customers over the last 12 months
                </p>
              </div>

              <div className="p-2 rounded-lg bg-[#e8eddf]">
                <FiUsers className="text-[#426653]" size={18} />
              </div>
            </div>

            <div className="w-full h-64">
              <Line data={customerGrowthData} options={lineChartOptions} />
            </div>

            <div className="grid grid-cols-2 gap-4 mt-5 pt-4 border-t border-[#deded3]">
              <div>
                <p className="text-xs text-[#858779]">
                  New customers this month
                </p>

                <p className="text-xl font-semibold text-[#284333] mt-1">
                  {formatNumber(customerAnalytics?.summary?.new_this_month)}
                </p>
              </div>

              <div>
                <p className="text-xs text-[#858779]">
                  New customers last month
                </p>

                <p className="text-xl font-semibold text-[#426653] mt-1">
                  {formatNumber(customerAnalytics?.summary?.new_last_month)}
                </p>
              </div>
            </div>
          </div>

          {/* CUSTOMER STATUS */}
          <div className="bg-[#fffefa] border border-[#deded3] rounded-lg p-5">
            <div className="mb-5">
              <h2 className="font-semibold text-[#284333]">
                Customer Overview
              </h2>

              <p className="text-xs text-[#858779] mt-1">
                Registered customer account status
              </p>
            </div>

            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#e8eddf] flex items-center justify-center">
                  <FiUsers className="text-[#426653]" size={19} />
                </div>

                <div className="flex-1">
                  <p className="text-xs text-[#858779]">Total Customers</p>

                  <p className="text-xl font-semibold text-[#284333]">
                    {formatNumber(customerStats?.total_customers)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-[#e8eddf] flex items-center justify-center">
                  <FiCheckCircle className="text-[#426653]" size={19} />
                </div>

                <div className="flex-1">
                  <p className="text-xs text-[#858779]">Active Customers</p>

                  <p className="text-xl font-semibold text-[#426653]">
                    {formatNumber(customerStats?.active_customers)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-red-50 flex items-center justify-center">
                  <FiXCircle className="text-red-500" size={19} />
                </div>

                <div className="flex-1">
                  <p className="text-xs text-[#858779]">Inactive Customers</p>

                  <p className="text-xl font-semibold text-red-500">
                    {formatNumber(customerStats?.inactive_customers)}
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#deded3]">
                <p className="text-xs text-[#858779]">Customer Orders</p>

                <p className="text-xl font-semibold text-[#284333] mt-1">
                  {formatNumber(customerStats?.total_orders)}
                </p>
              </div>
            </div>

            <Link
              to="/admin/customers"
              className="flex items-center justify-between text-sm text-[#426653] mt-5 pt-4 border-t border-[#deded3] hover:text-[#284333]"
            >
              View customers
              <FiArrowRight size={16} />
            </Link>
          </div>
        </div>

        {/* RECENT ORDERS AND TOP PRODUCTS */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {/* RECENT ORDERS */}
          <div className="xl:col-span-2 bg-[#fffefa] border border-[#deded3] rounded-lg overflow-hidden">
            <div className="p-5 flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-[#284333]">Recent Orders</h2>

                <p className="text-xs text-[#858779] mt-1">
                  Latest customer purchases
                </p>
              </div>

              <Link
                to="/admin/orders"
                className="text-xs text-[#426653] hover:text-[#284333] flex items-center gap-1"
              >
                View all
                <FiArrowRight size={14} />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left whitespace-nowrap">
                <thead className="bg-[#f0f1e9] text-[#858779] text-xs">
                  <tr>
                    <th className="px-5 py-3">Order</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Total</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>

                <tbody>
                  {recentOrders.length > 0 ? (
                    recentOrders.map((order) => (
                      <tr
                        key={order.id}
                        className="border-b border-[#deded3] hover:bg-[#faf9f4] transition"
                      >
                        <td className="px-5 py-4 font-medium text-[#284333]">
                          {order.order_number || `#${order.id}`}
                        </td>

                        <td className="px-5 py-4 text-[#526354]">
                          {getCustomerName(order)}
                        </td>

                        <td className="px-5 py-4 text-[#858779]">
                          {formatDate(order.created_at)}
                        </td>

                        <td className="px-5 py-4 text-[#284333]">
                          {formatCurrency(order.total)}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`px-2 py-1 rounded text-xs ${getStatusStyle(
                              order.order_status,
                            )}`}
                          >
                            {getStatusLabel(order.order_status)}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan="5"
                        className="px-5 py-10 text-center text-sm text-[#858779]"
                      >
                        No orders available yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* TOP SELLING PRODUCTS */}
          <div className="bg-[#fffefa] border border-[#deded3] rounded-lg p-5">
            <div className="mb-5">
              <h2 className="font-semibold text-[#284333]">
                Top Selling Products
              </h2>

              <p className="text-xs text-[#858779] mt-1">
                Most purchased products
              </p>
            </div>

            {topProducts.length > 0 ? (
              <div className="space-y-5">
                {topProducts.map((product, index) => (
                  <div key={product.id} className="flex items-center gap-3">
                    <span className="text-sm font-medium text-[#858779] w-4">
                      {index + 1}
                    </span>

                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        className="w-12 h-12 object-cover rounded-lg bg-[#f0f1e9]"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-[#f0f1e9] flex items-center justify-center">
                        <FiPackage size={19} className="text-[#858779]" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#284333] truncate">
                        {product.name}
                      </p>

                      <p className="text-xs text-[#858779] mt-1">
                        {formatNumber(product.sold)} units sold
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center">
                <FiPackage size={28} className="mx-auto text-[#b0b0a3]" />

                <p className="text-sm text-[#858779] mt-3">
                  No sales data available yet.
                </p>
              </div>
            )}

            <Link
              to="/admin/products"
              className="flex items-center justify-between text-sm text-[#426653] mt-6 pt-4 border-t border-[#deded3] hover:text-[#284333]"
            >
              View products
              <FiArrowRight size={16} />
            </Link>
          </div>
        </div>

        {/* PAYMENT OVERVIEW */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-[#fffefa] border border-[#deded3] rounded-lg p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#e8eddf] flex items-center justify-center">
                <FiCheckCircle className="text-[#426653]" size={20} />
              </div>

              <div>
                <h2 className="font-semibold text-[#284333]">Paid Orders</h2>

                <p className="text-xs text-[#858779]">
                  Successfully paid orders
                </p>
              </div>
            </div>

            <p className="text-2xl font-semibold text-[#284333] mt-5">
              {formatNumber(orderStats.paidOrders)}
            </p>

            <p className="text-sm text-[#426653] mt-1">
              {formatCurrency(orderStats.paidRevenue)}
            </p>
          </div>

          <div className="bg-[#fffefa] border border-[#deded3] rounded-lg p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#f7ecd5] flex items-center justify-center">
                <FiClock className="text-[#a56a1c]" size={20} />
              </div>

              <div>
                <h2 className="font-semibold text-[#284333]">Unpaid Orders</h2>

                <p className="text-xs text-[#858779]">
                  Orders awaiting payment
                </p>
              </div>
            </div>

            <p className="text-2xl font-semibold text-[#284333] mt-5">
              {formatNumber(orderStats.unpaidOrders)}
            </p>

            <p className="text-sm text-[#a56a1c] mt-1">
              {formatCurrency(orderStats.unpaidRevenue)}
            </p>
          </div>
        </div>

        {/* QUICK ACTIONS */}
        <div className="bg-[#fffefa] border border-[#deded3] rounded-lg p-5">
          <h2 className="font-semibold text-[#284333] mb-4">Quick Actions</h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Link
              to="/admin/products"
              className="flex items-center justify-between border border-[#deded3] rounded-lg p-4 hover:bg-[#f6f5ef] transition"
            >
              <div className="flex items-center gap-3">
                <FiPackage className="text-[#426653]" size={20} />

                <span className="text-sm text-[#284333]">Manage Products</span>
              </div>

              <FiArrowRight className="text-[#858779]" />
            </Link>

            <Link
              to="/admin/orders"
              className="flex items-center justify-between border border-[#deded3] rounded-lg p-4 hover:bg-[#f6f5ef] transition"
            >
              <div className="flex items-center gap-3">
                <FiShoppingBag className="text-[#426653]" size={20} />

                <span className="text-sm text-[#284333]">View Orders</span>
              </div>

              <FiArrowRight className="text-[#858779]" />
            </Link>

            <Link
              to="/admin/customers"
              className="flex items-center justify-between border border-[#deded3] rounded-lg p-4 hover:bg-[#f6f5ef] transition"
            >
              <div className="flex items-center gap-3">
                <FiUsers className="text-[#426653]" size={20} />

                <span className="text-sm text-[#284333]">View Customers</span>
              </div>

              <FiArrowRight className="text-[#858779]" />
            </Link>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
