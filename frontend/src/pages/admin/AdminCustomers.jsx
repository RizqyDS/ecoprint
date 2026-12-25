import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiUsers,
  FiUserCheck,
  FiUserX,
  FiShoppingBag,
  FiSearch,
  FiEye,
  FiCheckCircle,
  FiXCircle,
  FiRefreshCw,
  FiX,
  FiMail,
  FiCalendar,
  FiPackage,
  FiClock,
  FiChevronLeft,
  FiChevronRight,
  FiFilter,
  FiTrendingUp,
  FiTrendingDown,
  FiBarChart2,
} from "react-icons/fi";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";

import AdminLayout from "../../components/admin/AdminLayout";

const API_URL = "http://localhost:5001/api";

const CHART_COLORS = ["#365b47", "#d97757"];

const formatRupiah = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value || 0));

const formatNumber = (value) => Number(value || 0).toLocaleString("id-ID");

const formatDate = (value) => {
  if (!value) return "-";

  return new Date(value).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

const getInitials = (name) => {
  if (!name) return "C";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
};

const statusColor = (status) => {
  const colors = {
    pending: "bg-amber-50 text-amber-700",
    confirmed: "bg-blue-50 text-blue-700",
    processing: "bg-indigo-50 text-indigo-700",
    shipped: "bg-purple-50 text-purple-700",
    completed: "bg-green-50 text-green-700",
    cancelled: "bg-red-50 text-red-700",
    unpaid: "bg-amber-50 text-amber-700",
    paid: "bg-green-50 text-green-700",
  };

  return (
    colors[String(status || "").toLowerCase()] || "bg-gray-100 text-gray-600"
  );
};

function AdminCustomers() {
  const token = localStorage.getItem("arkaz-token");

  const [customers, setCustomers] = useState([]);

  const [stats, setStats] = useState({
    total_customers: 0,
    active_customers: 0,
    inactive_customers: 0,
    total_orders: 0,
  });

  // Customer analytics
  const [analytics, setAnalytics] = useState({
    period: 12,
    monthly_growth: [],
    top_customers: [],
    status_distribution: {
      total_customers: 0,
      active_customers: 0,
      inactive_customers: 0,
    },
    summary: {
      new_this_month: 0,
      new_last_month: 0,
    },
  });

  const [analyticsPeriod, setAnalyticsPeriod] = useState("12");
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [analyticsError, setAnalyticsError] = useState("");

  // Search and filter
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Sorting
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState("desc");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 0,
    limit: 10,
    totalCustomers: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  // Customer detail
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  // ==========================================
  // FETCH CUSTOMER STATISTICS
  // ==========================================
  const fetchStats = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/customers/stats`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load customer statistics.");
      }

      setStats(
        data.stats || {
          total_customers: 0,
          active_customers: 0,
          inactive_customers: 0,
          total_orders: 0,
        },
      );
    } catch (err) {
      console.error("Fetch customer stats error:", err);
    }
  }, [token]);

  // ==========================================
  // FETCH CUSTOMER ANALYTICS
  // ==========================================
  const fetchAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    setAnalyticsError("");

    try {
      const response = await fetch(
        `${API_URL}/customers/analytics?months=${analyticsPeriod}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load customer analytics.");
      }

      setAnalytics(
        data.analytics || {
          period: Number(analyticsPeriod),
          monthly_growth: [],
          top_customers: [],
          status_distribution: {
            total_customers: 0,
            active_customers: 0,
            inactive_customers: 0,
          },
          summary: {
            new_this_month: 0,
            new_last_month: 0,
          },
        },
      );
    } catch (err) {
      console.error("Fetch customer analytics error:", err);
      setAnalyticsError(err.message || "Failed to load analytics.");
    } finally {
      setAnalyticsLoading(false);
    }
  }, [analyticsPeriod, token]);

  // ==========================================
  // FETCH CUSTOMERS
  // ==========================================
  const fetchCustomers = useCallback(async () => {
    setLoading(true);

    try {
      setError("");

      const params = new URLSearchParams();

      params.set("page", String(currentPage));
      params.set("limit", String(limit));
      params.set("sortBy", sortBy);
      params.set("sortOrder", sortOrder);

      if (search.trim()) {
        params.set("search", search.trim());
      }

      if (statusFilter !== "all") {
        params.set("status", statusFilter);
      }

      const response = await fetch(
        `${API_URL}/customers?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load customers.");
      }

      setCustomers(data.customers || []);

      if (data.pagination) {
        setPagination(data.pagination);

        if (data.pagination.currentPage !== currentPage) {
          setCurrentPage(data.pagination.currentPage);
        }
      }
    } catch (err) {
      setCustomers([]);
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [currentPage, limit, search, statusFilter, sortBy, sortOrder, token]);

  // ==========================================
  // FETCH EFFECTS
  // ==========================================
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchCustomers();
    }, 300);

    return () => clearTimeout(timer);
  }, [fetchCustomers]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchStats();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchStats]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAnalytics();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchAnalytics]);

  // ==========================================
  // SEARCH
  // ==========================================
  const handleSearchChange = (value) => {
    setSearch(value);
    setCurrentPage(1);
  };

  // ==========================================
  // STATUS FILTER
  // ==========================================
  const handleStatusChange = (value) => {
    setStatusFilter(value);
    setCurrentPage(1);
  };

  // ==========================================
  // SORTING
  // ==========================================
  const handleSortChange = (value) => {
    const [newSortBy, newSortOrder] = value.split("-");

    setSortBy(newSortBy);
    setSortOrder(newSortOrder);
    setCurrentPage(1);
  };

  // ==========================================
  // PAGE LIMIT
  // ==========================================
  const handleLimitChange = (value) => {
    setLimit(Number(value));
    setCurrentPage(1);
  };

  // ==========================================
  // ANALYTICS PERIOD
  // ==========================================
  const handleAnalyticsPeriodChange = (value) => {
    setAnalyticsPeriod(value);
  };

  // ==========================================
  // PAGINATION
  // ==========================================
  const handlePreviousPage = () => {
    if (pagination.hasPrevPage) {
      setCurrentPage((previous) => previous - 1);
    }
  };

  const handleNextPage = () => {
    if (pagination.hasNextPage) {
      setCurrentPage((previous) => previous + 1);
    }
  };

  // ==========================================
  // REFRESH
  // ==========================================
  const handleRefresh = () => {
    fetchCustomers();
    fetchStats();
    fetchAnalytics();
  };

  // ==========================================
  // VIEW CUSTOMER DETAIL
  // ==========================================
  const handleViewCustomer = async (customerId) => {
    setSelectedCustomer(null);
    setDetailError("");
    setDetailLoading(true);

    try {
      const response = await fetch(`${API_URL}/customers/${customerId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load customer details.");
      }

      setSelectedCustomer(data);
    } catch (err) {
      setDetailError(err.message || "Failed to load customer details.");
    } finally {
      setDetailLoading(false);
    }
  };

  // ==========================================
  // ACTIVATE / DEACTIVATE CUSTOMER
  // ==========================================
  const handleToggleStatus = async (customer) => {
    const nextStatus = !customer.is_active;

    const actionText = nextStatus ? "activate" : "deactivate";

    const confirmed = window.confirm(
      `Are you sure you want to ${actionText} ${customer.name}'s account?`,
    );

    if (!confirmed) return;

    setActionLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/customers/${customer.id}/status`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            is_active: nextStatus,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update customer status.");
      }

      await Promise.all([fetchCustomers(), fetchStats(), fetchAnalytics()]);

      if (String(selectedCustomer?.customer?.id) === String(customer.id)) {
        await handleViewCustomer(customer.id);
      }

      window.alert(
        data.message ||
          `Customer account ${nextStatus ? "activated" : "deactivated"} successfully.`,
      );
    } catch (err) {
      window.alert(err.message || "Failed to update customer status.");
    } finally {
      setActionLoading(false);
    }
  };

  // ==========================================
  // STATISTICS CARDS
  // ==========================================
  const statCards = useMemo(
    () => [
      {
        label: "Total Customers",
        value: stats.total_customers,
        icon: <FiUsers />,
        color: "bg-[#edf2ed] text-[#284333]",
      },
      {
        label: "Active Customers",
        value: stats.active_customers,
        icon: <FiUserCheck />,
        color: "bg-green-50 text-green-700",
      },
      {
        label: "Inactive Customers",
        value: stats.inactive_customers,
        icon: <FiUserX />,
        color: "bg-red-50 text-red-600",
      },
      {
        label: "Total Orders",
        value: stats.total_orders,
        icon: <FiShoppingBag />,
        color: "bg-blue-50 text-blue-700",
      },
    ],
    [stats],
  );

  // ==========================================
  // ANALYTICS DERIVED DATA
  // ==========================================
  const detailCustomer = selectedCustomer?.customer;
  const detailOrders = selectedCustomer?.orders || [];

  const statusDistribution = analytics.status_distribution || {};

  const pieData = [
    {
      name: "Active",
      value: Number(statusDistribution.active_customers || 0),
    },
    {
      name: "Inactive",
      value: Number(statusDistribution.inactive_customers || 0),
    },
  ].filter((item) => item.value > 0);

  const monthlySummary = analytics.summary || {};

  const newThisMonth = Number(monthlySummary.new_this_month || 0);
  const newLastMonth = Number(monthlySummary.new_last_month || 0);

  const growthPercentage =
    newLastMonth === 0
      ? newThisMonth > 0
        ? 100
        : 0
      : ((newThisMonth - newLastMonth) / newLastMonth) * 100;

  const growthLabel =
    newLastMonth === 0 && newThisMonth > 0
      ? "New growth"
      : `${Math.abs(growthPercentage).toFixed(1)}%`;

  const startItem =
    pagination.totalCustomers === 0
      ? 0
      : (pagination.currentPage - 1) * pagination.limit + 1;

  const endItem = Math.min(
    pagination.currentPage * pagination.limit,
    pagination.totalCustomers,
  );

  return (
    <AdminLayout>
      <div className="min-h-screen bg-[#fffefa] px-4 py-6 md:px-8">
        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-[#858779]">
              Customer Management
            </p>

            <h1 className="font-primary text-2xl font-semibold text-[#284333] md:text-3xl">
              Customers
            </h1>

            <p className="mt-2 text-sm text-[#858779]">
              Manage your customers and monitor their order activity.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading || analyticsLoading}
            className="flex items-center justify-center gap-2 self-start rounded-lg border border-[#deded3] px-4 py-2.5 text-sm font-medium text-[#284333] transition hover:bg-[#f3f4ef] disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
          >
            <FiRefreshCw
              className={loading || analyticsLoading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* Statistics */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-[#e8e8df] bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[#858779]">{stat.label}</p>

                  <h2 className="mt-2 text-2xl font-semibold text-[#284333]">
                    {formatNumber(stat.value)}
                  </h2>
                </div>

                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl text-xl ${stat.color}`}
                >
                  {stat.icon}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ================================== */}
        {/* CUSTOMER ANALYTICS */}
        {/* ================================== */}
        <section className="mb-8">
          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-[0.2em] text-[#858779]">
                Customer Insights
              </p>

              <h2 className="font-primary text-xl font-semibold text-[#284333]">
                Customer Analytics
              </h2>

              <p className="mt-1 text-sm text-[#858779]">
                Understand customer growth and account activity.
              </p>
            </div>

            <select
              value={analyticsPeriod}
              onChange={(e) => handleAnalyticsPeriodChange(e.target.value)}
              className="rounded-lg border border-[#deded3] bg-white px-4 py-2.5 text-sm text-[#284333] outline-none focus:border-[#365b47]"
            >
              <option value="3">Last 3 Months</option>
              <option value="6">Last 6 Months</option>
              <option value="12">Last 12 Months</option>
              <option value="24">Last 24 Months</option>
            </select>
          </div>

          {analyticsError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5">
              <p className="text-sm text-red-700">{analyticsError}</p>

              <button
                type="button"
                onClick={fetchAnalytics}
                className="mt-3 text-sm font-semibold text-red-700 underline"
              >
                Try again
              </button>
            </div>
          ) : analyticsLoading ? (
            <div className="rounded-xl border border-[#e8e8df] bg-white p-12 text-center text-sm text-[#858779]">
              Loading customer analytics...
            </div>
          ) : (
            <>
              {/* New Customer Summary */}
              <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-[#e8e8df] bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-[#858779]">
                      New Customers This Month
                    </p>

                    <span className="rounded-lg bg-[#edf2ed] p-2 text-[#365b47]">
                      <FiUsers />
                    </span>
                  </div>

                  <p className="mt-3 text-3xl font-semibold text-[#284333]">
                    {formatNumber(newThisMonth)}
                  </p>

                  <p className="mt-2 text-xs text-[#858779]">
                    Registered during the current month
                  </p>
                </div>

                <div className="rounded-xl border border-[#e8e8df] bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-[#858779]">Previous Month</p>

                    <span className="rounded-lg bg-[#f3f1e9] p-2 text-[#8a7955]">
                      <FiCalendar />
                    </span>
                  </div>

                  <p className="mt-3 text-3xl font-semibold text-[#284333]">
                    {formatNumber(newLastMonth)}
                  </p>

                  <p className="mt-2 text-xs text-[#858779]">
                    Customers registered last month
                  </p>
                </div>

                <div className="rounded-xl border border-[#e8e8df] bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-[#858779]">Monthly Growth</p>

                    <span
                      className={`rounded-lg p-2 ${
                        growthPercentage >= 0
                          ? "bg-green-50 text-green-700"
                          : "bg-red-50 text-red-600"
                      }`}
                    >
                      {growthPercentage >= 0 ? (
                        <FiTrendingUp />
                      ) : (
                        <FiTrendingDown />
                      )}
                    </span>
                  </div>

                  <p className="mt-3 text-3xl font-semibold text-[#284333]">
                    {growthLabel}
                  </p>

                  <p className="mt-2 text-xs text-[#858779]">
                    Compared with the previous month
                  </p>
                </div>
              </div>

              {/* Charts */}
              <div className="mb-5 grid grid-cols-1 gap-5 xl:grid-cols-3">
                {/* Monthly Growth */}
                <div className="rounded-xl border border-[#e8e8df] bg-white p-5 shadow-sm xl:col-span-2">
                  <div className="mb-6">
                    <h3 className="font-primary text-base font-semibold text-[#284333]">
                      Customer Growth
                    </h3>

                    <p className="mt-1 text-xs text-[#858779]">
                      Monthly customer registrations
                    </p>
                  </div>

                  <div className="h-[280px] w-full">
                    {analytics.monthly_growth.length === 0 ? (
                      <div className="flex h-full items-center justify-center text-sm text-[#858779]">
                        No growth data available.
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={analytics.monthly_growth}
                          margin={{
                            top: 10,
                            right: 10,
                            left: -20,
                            bottom: 0,
                          }}
                        >
                          <defs>
                            <linearGradient
                              id="customerGrowthGradient"
                              x1="0"
                              y1="0"
                              x2="0"
                              y2="1"
                            >
                              <stop
                                offset="0%"
                                stopColor="#365b47"
                                stopOpacity={0.3}
                              />

                              <stop
                                offset="95%"
                                stopColor="#365b47"
                                stopOpacity={0.02}
                              />
                            </linearGradient>
                          </defs>

                          <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke="#e8e8df"
                          />

                          <XAxis
                            dataKey="label"
                            tick={{ fontSize: 11, fill: "#858779" }}
                            axisLine={false}
                            tickLine={false}
                          />

                          <YAxis
                            allowDecimals={false}
                            tick={{ fontSize: 11, fill: "#858779" }}
                            axisLine={false}
                            tickLine={false}
                          />

                          <Tooltip
                            formatter={(value) => [
                              `${value} customers`,
                              "New Customers",
                            ]}
                            contentStyle={{
                              borderRadius: 10,
                              border: "1px solid #e8e8df",
                              fontSize: 12,
                            }}
                          />

                          <Area
                            type="monotone"
                            dataKey="total_customers"
                            stroke="#365b47"
                            strokeWidth={2.5}
                            fill="url(#customerGrowthGradient)"
                            activeDot={{ r: 5 }}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                {/* Status Distribution */}
                <div className="rounded-xl border border-[#e8e8df] bg-white p-5 shadow-sm">
                  <div className="mb-4">
                    <h3 className="font-primary text-base font-semibold text-[#284333]">
                      Account Distribution
                    </h3>

                    <p className="mt-1 text-xs text-[#858779]">
                      Active and inactive customers
                    </p>
                  </div>

                  <div className="relative h-[220px]">
                    {pieData.length === 0 ? (
                      <div className="flex h-full items-center justify-center text-sm text-[#858779]">
                        No customer data available.
                      </div>
                    ) : (
                      <>
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={pieData}
                              dataKey="value"
                              nameKey="name"
                              cx="50%"
                              cy="50%"
                              innerRadius={58}
                              outerRadius={85}
                              paddingAngle={4}
                            >
                              {pieData.map((entry, index) => (
                                <Cell
                                  key={entry.name}
                                  fill={CHART_COLORS[index]}
                                />
                              ))}
                            </Pie>

                            <Tooltip
                              formatter={(value) => [`${value} customers`]}
                            />
                          </PieChart>
                        </ResponsiveContainer>

                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                          <span className="text-2xl font-semibold text-[#284333]">
                            {formatNumber(statusDistribution.total_customers)}
                          </span>

                          <span className="text-xs text-[#858779]">
                            Customers
                          </span>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="mt-3 space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 text-[#6f7468]">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#365b47]" />
                        Active
                      </span>

                      <span className="font-semibold text-[#284333]">
                        {formatNumber(statusDistribution.active_customers)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 text-[#6f7468]">
                        <span className="h-2.5 w-2.5 rounded-full bg-[#d97757]" />
                        Inactive
                      </span>

                      <span className="font-semibold text-[#284333]">
                        {formatNumber(statusDistribution.inactive_customers)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Top Customers */}
              <div className="rounded-xl border border-[#e8e8df] bg-white p-5 shadow-sm">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <h3 className="font-primary text-base font-semibold text-[#284333]">
                      Top 5 Customers
                    </h3>

                    <p className="mt-1 text-xs text-[#858779]">
                      Customers ranked by total orders
                    </p>
                  </div>

                  <span className="rounded-lg bg-[#edf2ed] p-2.5 text-[#365b47]">
                    <FiBarChart2 />
                  </span>
                </div>

                {analytics.top_customers.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-[#deded3] px-5 py-10 text-center text-sm text-[#858779]">
                    No customer orders available yet.
                  </div>
                ) : (
                  <>
                    <div className="mb-5 space-y-4">
                      {analytics.top_customers.map((customer, index) => (
                        <div
                          key={customer.id}
                          className="flex items-center gap-3"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#edf2ed] text-sm font-semibold text-[#284333]">
                            {index + 1}
                          </span>

                          {customer.avatar_url ? (
                            <img
                              src={customer.avatar_url}
                              alt={customer.name}
                              className="h-10 w-10 shrink-0 rounded-full border border-[#e8e8df] object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e8eee8] text-sm font-semibold text-[#284333]">
                              {getInitials(customer.name)}
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-[#284333]">
                              {customer.name}
                            </p>

                            <p className="truncate text-xs text-[#858779]">
                              {customer.email}
                            </p>
                          </div>

                          <div className="shrink-0 text-right">
                            <p className="text-sm font-semibold text-[#284333]">
                              {formatNumber(customer.total_orders)}
                            </p>

                            <p className="text-xs text-[#858779]">Orders</p>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="h-[220px] w-full border-t border-[#efefe8] pt-5">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={analytics.top_customers}
                          layout="vertical"
                          margin={{
                            top: 0,
                            right: 15,
                            left: 5,
                            bottom: 0,
                          }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            horizontal={false}
                            stroke="#e8e8df"
                          />

                          <XAxis
                            type="number"
                            allowDecimals={false}
                            tick={{ fontSize: 10, fill: "#858779" }}
                            axisLine={false}
                            tickLine={false}
                          />

                          <YAxis
                            type="category"
                            dataKey="name"
                            width={95}
                            tick={{ fontSize: 10, fill: "#858779" }}
                            axisLine={false}
                            tickLine={false}
                          />

                          <Tooltip
                            formatter={(value) => [
                              `${value} orders`,
                              "Total Orders",
                            ]}
                          />

                          <Bar
                            dataKey="total_orders"
                            fill="#365b47"
                            radius={[0, 5, 5, 0]}
                            barSize={18}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </section>

        {/* ================================== */}
        {/* CUSTOMER TABLE */}
        {/* ================================== */}
        <div className="overflow-hidden rounded-xl border border-[#e8e8df] bg-white shadow-sm">
          {/* Search, Filter and Sorting */}
          <div className="flex flex-col gap-5 border-b border-[#e8e8df] p-5">
            <div>
              <h2 className="font-primary text-lg font-semibold text-[#284333]">
                Customer List
              </h2>

              <p className="mt-1 text-xs text-[#858779]">
                View and manage registered customer accounts.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {/* Search */}
              <div className="relative">
                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[#858779]" />

                <input
                  type="text"
                  value={search}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Search name or email..."
                  className="w-full rounded-lg border border-[#deded3] bg-[#fffefa] py-2.5 pl-10 pr-4 text-sm text-[#284333] outline-none transition focus:border-[#365b47]"
                />
              </div>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="rounded-lg border border-[#deded3] bg-[#fffefa] px-4 py-2.5 text-sm text-[#284333] outline-none focus:border-[#365b47]"
              >
                <option value="all">All Customers</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>

              {/* Sorting */}
              <div className="relative">
                <FiFilter className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#858779]" />

                <select
                  value={`${sortBy}-${sortOrder}`}
                  onChange={(e) => handleSortChange(e.target.value)}
                  className="w-full appearance-none rounded-lg border border-[#deded3] bg-[#fffefa] py-2.5 pl-10 pr-4 text-sm text-[#284333] outline-none focus:border-[#365b47]"
                >
                  <option value="name-asc">Name (A-Z)</option>
                  <option value="name-desc">Name (Z-A)</option>
                  <option value="created_at-desc">Newest Customers</option>
                  <option value="created_at-asc">Oldest Customers</option>
                  <option value="total_orders-desc">Most Orders</option>
                  <option value="total_orders-asc">Fewest Orders</option>
                </select>
              </div>

              {/* Rows per page */}
              <select
                value={limit}
                onChange={(e) => handleLimitChange(e.target.value)}
                className="rounded-lg border border-[#deded3] bg-[#fffefa] px-4 py-2.5 text-sm text-[#284333] outline-none focus:border-[#365b47]"
              >
                <option value="5">5 per page</option>
                <option value="10">10 per page</option>
                <option value="20">20 per page</option>
                <option value="50">50 per page</option>
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-[#f7f7f2]">
                <tr className="text-xs uppercase tracking-wider text-[#858779]">
                  <th className="px-6 py-4 font-semibold">Customer</th>
                  <th className="px-6 py-4 font-semibold">Email</th>
                  <th className="px-6 py-4 text-center font-semibold">
                    Orders
                  </th>
                  <th className="px-6 py-4 font-semibold">Joined Date</th>
                  <th className="px-6 py-4 text-center font-semibold">
                    Status
                  </th>
                  <th className="px-6 py-4 text-center font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#efefe8]">
                {loading ? (
                  <tr>
                    <td
                      colSpan="6"
                      className="px-6 py-14 text-center text-sm text-[#858779]"
                    >
                      Loading customers...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan="6" className="px-6 py-14 text-center">
                      <p className="text-sm text-red-600">{error}</p>

                      <button
                        type="button"
                        onClick={handleRefresh}
                        className="mt-3 text-sm font-medium text-[#365b47] underline"
                      >
                        Try again
                      </button>
                    </td>
                  </tr>
                ) : customers.length === 0 ? (
                  <tr>
                    <td
                      colSpan="6"
                      className="px-6 py-14 text-center text-sm text-[#858779]"
                    >
                      No customers found.
                    </td>
                  </tr>
                ) : (
                  customers.map((customer) => (
                    <tr
                      key={customer.id}
                      className="transition hover:bg-[#fafaf6]"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          {customer.avatar_url ? (
                            <img
                              src={customer.avatar_url}
                              alt={customer.name}
                              className="h-10 w-10 rounded-full border border-[#e8e8df] object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e8eee8] text-sm font-semibold text-[#284333]">
                              {getInitials(customer.name)}
                            </div>
                          )}

                          <span className="whitespace-nowrap text-sm font-semibold text-[#284333]">
                            {customer.name}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-sm text-[#6f7468]">
                        {customer.email}
                      </td>

                      <td className="px-6 py-4 text-center text-sm font-medium text-[#284333]">
                        {customer.total_orders || 0}
                      </td>

                      <td className="whitespace-nowrap px-6 py-4 text-sm text-[#6f7468]">
                        {formatDate(customer.created_at)}
                      </td>

                      <td className="px-6 py-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                            customer.is_active
                              ? "bg-green-50 text-green-700"
                              : "bg-red-50 text-red-600"
                          }`}
                        >
                          {customer.is_active ? (
                            <FiCheckCircle />
                          ) : (
                            <FiXCircle />
                          )}

                          {customer.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleViewCustomer(customer.id)}
                            title="View details"
                            className="rounded-lg bg-[#edf2ed] p-2.5 text-[#284333] transition hover:bg-[#dce7dc]"
                          >
                            <FiEye />
                          </button>

                          <button
                            type="button"
                            disabled={actionLoading}
                            onClick={() => handleToggleStatus(customer)}
                            title={
                              customer.is_active
                                ? "Deactivate customer"
                                : "Activate customer"
                            }
                            className={`rounded-lg p-2.5 transition disabled:opacity-50 ${
                              customer.is_active
                                ? "bg-red-50 text-red-600 hover:bg-red-100"
                                : "bg-green-50 text-green-700 hover:bg-green-100"
                            }`}
                          >
                            {customer.is_active ? <FiUserX /> : <FiUserCheck />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-col gap-4 border-t border-[#e8e8df] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[#858779]">
              Showing{" "}
              <span className="font-semibold text-[#284333]">{startItem}</span>{" "}
              to <span className="font-semibold text-[#284333]">{endItem}</span>{" "}
              of{" "}
              <span className="font-semibold text-[#284333]">
                {pagination.totalCustomers}
              </span>{" "}
              customers
            </p>

            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <span className="text-xs text-[#858779]">
                Page {pagination.currentPage} of {pagination.totalPages}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePreviousPage}
                  disabled={!pagination.hasPrevPage || loading}
                  className="flex items-center gap-1 rounded-lg border border-[#deded3] px-3 py-2 text-sm font-medium text-[#284333] transition hover:bg-[#f3f4ef] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <FiChevronLeft />
                  Previous
                </button>

                <button
                  type="button"
                  onClick={handleNextPage}
                  disabled={!pagination.hasNextPage || loading}
                  className="flex items-center gap-1 rounded-lg border border-[#deded3] px-3 py-2 text-sm font-medium text-[#284333] transition hover:bg-[#f3f4ef] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <FiChevronRight />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ================================== */}
        {/* CUSTOMER DETAIL MODAL */}
        {/* ================================== */}
        {(detailLoading || detailError || selectedCustomer) && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={() => {
              if (!detailLoading) {
                setSelectedCustomer(null);
                setDetailError("");
              }
            }}
          >
            <div
              className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-[#fffefa] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#e8e8df] bg-[#fffefa] px-6 py-5">
                <div>
                  <h2 className="font-primary text-xl font-semibold text-[#284333]">
                    Customer Details
                  </h2>

                  <p className="mt-1 text-xs text-[#858779]">
                    Customer information and order history.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedCustomer(null);
                    setDetailError("");
                  }}
                  className="rounded-lg p-2 text-[#858779] transition hover:bg-[#f0f0e9] hover:text-[#284333]"
                >
                  <FiX size={20} />
                </button>
              </div>

              <div className="p-6">
                {detailLoading ? (
                  <div className="py-16 text-center text-sm text-[#858779]">
                    Loading customer details...
                  </div>
                ) : detailError ? (
                  <div className="py-12 text-center">
                    <p className="text-sm text-red-600">{detailError}</p>

                    <button
                      type="button"
                      onClick={() => setDetailError("")}
                      className="mt-3 text-sm text-[#365b47] underline"
                    >
                      Close message
                    </button>
                  </div>
                ) : detailCustomer ? (
                  <>
                    {/* Profile */}
                    <div className="flex flex-col gap-5 rounded-xl border border-[#e8e8df] bg-white p-5 sm:flex-row sm:items-center">
                      {detailCustomer.avatar_url ? (
                        <img
                          src={detailCustomer.avatar_url}
                          alt={detailCustomer.name}
                          className="h-20 w-20 rounded-full border border-[#e8e8df] object-cover"
                        />
                      ) : (
                        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#e8eee8] text-2xl font-semibold text-[#284333]">
                          {getInitials(detailCustomer.name)}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <h3 className="text-lg font-semibold text-[#284333]">
                          {detailCustomer.name}
                        </h3>

                        <p className="mt-1 flex items-center gap-2 break-all text-sm text-[#858779]">
                          <FiMail className="shrink-0" />
                          {detailCustomer.email}
                        </p>

                        <p className="mt-2 flex items-center gap-2 text-xs text-[#858779]">
                          <FiCalendar />
                          Joined {formatDate(detailCustomer.created_at)}
                        </p>
                      </div>

                      <div>
                        <span
                          className={`inline-flex rounded-full px-3 py-1.5 text-xs font-medium ${
                            detailCustomer.is_active
                              ? "bg-green-50 text-green-700"
                              : "bg-red-50 text-red-600"
                          }`}
                        >
                          {detailCustomer.is_active ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </div>

                    {/* Customer Order Summary */}
                    <div className="my-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="rounded-xl bg-[#edf2ed] p-5">
                        <div className="flex items-center gap-2 text-sm text-[#6f7468]">
                          <FiShoppingBag />
                          Total Orders
                        </div>

                        <p className="mt-2 text-2xl font-semibold text-[#284333]">
                          {selectedCustomer.total_orders || 0}
                        </p>
                      </div>

                      <div className="rounded-xl bg-[#f3f1e9] p-5">
                        <div className="flex items-center gap-2 text-sm text-[#6f7468]">
                          <FiPackage />
                          Customer ID
                        </div>

                        <p className="mt-2 text-2xl font-semibold text-[#284333]">
                          #{detailCustomer.id}
                        </p>
                      </div>
                    </div>

                    {/* Order History */}
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="font-primary text-lg font-semibold text-[#284333]">
                        Order History
                      </h3>

                      <span className="text-xs text-[#858779]">
                        {detailOrders.length} orders
                      </span>
                    </div>

                    {detailOrders.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[#deded3] px-5 py-10 text-center">
                        <FiShoppingBag className="mx-auto text-3xl text-[#a4a697]" />

                        <p className="mt-3 text-sm font-medium text-[#284333]">
                          No orders yet
                        </p>

                        <p className="mt-1 text-xs text-[#858779]">
                          This customer has not placed any orders.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {detailOrders.map((order) => (
                          <div
                            key={order.id}
                            className="rounded-xl border border-[#e8e8df] bg-white p-4"
                          >
                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                              <div>
                                <p className="text-sm font-semibold text-[#284333]">
                                  {order.order_number}
                                </p>

                                <p className="mt-1 flex items-center gap-1.5 text-xs text-[#858779]">
                                  <FiClock />
                                  {formatDate(order.created_at)}
                                </p>
                              </div>

                              <span
                                className={`w-fit rounded-full px-3 py-1 text-xs font-medium capitalize ${statusColor(
                                  order.order_status,
                                )}`}
                              >
                                {order.order_status}
                              </span>
                            </div>

                            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#efefe8] pt-4 sm:grid-cols-4">
                              <div>
                                <p className="text-xs text-[#858779]">Total</p>

                                <p className="mt-1 text-sm font-semibold text-[#284333]">
                                  {formatRupiah(order.total)}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs text-[#858779]">Items</p>

                                <p className="mt-1 text-sm font-semibold text-[#284333]">
                                  {order.total_items || 0}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs text-[#858779]">
                                  Payment
                                </p>

                                <span
                                  className={`mt-1 inline-block rounded-full px-2 py-1 text-xs capitalize ${statusColor(
                                    order.payment_status,
                                  )}`}
                                >
                                  {order.payment_status}
                                </span>
                              </div>

                              <div>
                                <p className="text-xs text-[#858779]">
                                  Delivery
                                </p>

                                <p className="mt-1 text-sm font-medium capitalize text-[#284333]">
                                  {order.delivery_method || "-"}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Modal Actions */}
                    <div className="mt-6 flex flex-col-reverse justify-between gap-3 border-t border-[#e8e8df] pt-5 sm:flex-row sm:items-center">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCustomer(null);
                          setDetailError("");
                        }}
                        className="rounded-lg border border-[#deded3] px-5 py-2.5 text-sm font-medium text-[#284333] transition hover:bg-[#f3f4ef]"
                      >
                        Close
                      </button>

                      <button
                        type="button"
                        disabled={actionLoading}
                        onClick={() => handleToggleStatus(detailCustomer)}
                        className={`flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium text-white transition disabled:opacity-50 ${
                          detailCustomer.is_active
                            ? "bg-red-600 hover:bg-red-700"
                            : "bg-[#365b47] hover:bg-[#284333]"
                        }`}
                      >
                        {detailCustomer.is_active ? (
                          <>
                            <FiUserX />
                            Deactivate Account
                          </>
                        ) : (
                          <>
                            <FiUserCheck />
                            Activate Account
                          </>
                        )}
                      </button>
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

export default AdminCustomers;
