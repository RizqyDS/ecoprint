
import { useCallback, useEffect, useState } from "react";
import {
  FiUsers,
  FiUserCheck,
  FiUserX,
  FiTrendingUp,
  FiTrendingDown,
  FiRefreshCw,
  FiCalendar,
  FiShoppingBag,
  FiBarChart2,
  FiAlertCircle,
} from "react-icons/fi";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";

import AdminLayout from "../../components/admin/AdminLayout";

const API_URL = "http://localhost:5001/api";

const formatNumber = (value) =>
  new Intl.NumberFormat("id-ID").format(Number(value) || 0);

const getInitials = (name) => {
  if (!name) return "U";

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
};

const formatMonth = (value) => {
  if (!value) return "-";

  const [year, month] = value.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);

  return date.toLocaleDateString("en-US", {
    month: "short",
  });
};

const StatCard = ({
  title,
  value,
  description,
  icon: Icon,
  iconColor,
  iconBg,
}) => (
  <div className="bg-white rounded-2xl border border-[#e7e9df] p-5 shadow-sm">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm text-[#858779] font-medium">
          {title}
        </p>

        <h3 className="text-2xl font-bold text-[#284333] mt-2">
          {formatNumber(value)}
        </h3>

        <p className="text-xs text-[#858779] mt-2">
          {description}
        </p>
      </div>

      <div
        className={`w-11 h-11 rounded-xl flex items-center justify-center ${iconBg}`}
      >
        <Icon className={iconColor} size={21} />
      </div>
    </div>
  </div>
);

export default function CustomerAnalytics() {
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);

  const [months, setMonths] = useState(12);

  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);

  const [error, setError] = useState("");

  const fetchStats = useCallback(async () => {
    try {
      const token = localStorage.getItem("arkaz-token");

      const response = await fetch(
        `${API_URL}/customers/stats`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Failed to load customer statistics."
        );
      }

      setStats(data.stats);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingStats(false);
    }
  }, []);

  const fetchAnalytics = useCallback(async () => {
    try {
      setError("");

      const token = localStorage.getItem("arkaz-token");

      const response = await fetch(
        `${API_URL}/customers/analytics?months=${months}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Failed to load customer analytics."
        );
      }

      setAnalytics(data.analytics);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingAnalytics(false);
    }
  }, [months]);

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

  const handleRefresh = () => {
    setLoadingStats(true);
    setLoadingAnalytics(true);

    fetchStats();
    fetchAnalytics();
  };

  const isLoading = loadingStats || loadingAnalytics;

  const summary = analytics?.summary || {};
  const distribution = analytics?.status_distribution || {};

  const newThisMonth = Number(summary.new_this_month) || 0;
  const newLastMonth = Number(summary.new_last_month) || 0;

  const growthDifference = newThisMonth - newLastMonth;

  const growthPercentage =
    newLastMonth > 0
      ? ((growthDifference / newLastMonth) * 100).toFixed(1)
      : newThisMonth > 0
        ? "100"
        : "0";

  const chartData = (analytics?.monthly_growth || []).map(
    (item) => ({
      ...item,
      monthLabel: formatMonth(item.month),
    })
  );

  const maxCustomers = Math.max(
    5,
    ...chartData.map((item) => Number(item.total_customers) || 0)
  );

  return (
    <AdminLayout>
      <div className="space-y-6">

        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#284333]">
              Customer Analytics
            </h1>

            <p className="text-sm text-[#858779] mt-1">
              Monitor customer growth and engagement.
            </p>
          </div>

          <button
            onClick={handleRefresh}
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#284333] text-white text-sm font-medium hover:bg-[#365b47] disabled:opacity-60 transition"
          >
            <FiRefreshCw
              className={isLoading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* ERROR */}
        {error && (
          <div className="flex items-start gap-3 p-4 rounded-xl border border-red-200 bg-red-50 text-red-700">
            <FiAlertCircle size={20} className="mt-0.5" />

            <div>
              <p className="font-semibold text-sm">
                Unable to load analytics
              </p>

              <p className="text-sm mt-1">
                {error}
              </p>
            </div>
          </div>
        )}

        {/* STAT CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">

          <StatCard
            title="Total Customers"
            value={stats?.total_customers}
            description="All registered customers"
            icon={FiUsers}
            iconColor="text-[#284333]"
            iconBg="bg-[#eaf0e9]"
          />

          <StatCard
            title="Active Customers"
            value={stats?.active_customers}
            description="Currently active accounts"
            icon={FiUserCheck}
            iconColor="text-green-700"
            iconBg="bg-green-50"
          />

          <StatCard
            title="Inactive Customers"
            value={stats?.inactive_customers}
            description="Currently inactive accounts"
            icon={FiUserX}
            iconColor="text-orange-600"
            iconBg="bg-orange-50"
          />

        </div>

        {/* MONTHLY GROWTH */}
        <section className="bg-white rounded-2xl border border-[#e7e9df] p-5 shadow-sm">

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">

            <div>
              <h2 className="font-bold text-[#284333] text-lg">
                Monthly Customer Growth
              </h2>

              <p className="text-sm text-[#858779] mt-1">
                Number of new customers registered each month.
              </p>
            </div>

            <div className="flex items-center gap-2 border border-[#deded3] rounded-xl px-3 py-2">
              <FiCalendar className="text-[#858779]" />

              <select
                value={months}
                onChange={(e) => {
                  setMonths(Number(e.target.value));
                  setLoadingAnalytics(true);
                }}
                className="bg-transparent text-sm text-[#284333] outline-none cursor-pointer"
              >
                <option value={3}>Last 3 Months</option>
                <option value={6}>Last 6 Months</option>
                <option value={12}>Last 12 Months</option>
                <option value={24}>Last 24 Months</option>
              </select>
            </div>

          </div>

          <div className="h-[300px] w-full">

            {loadingAnalytics ? (
              <div className="h-full flex items-center justify-center text-sm text-[#858779]">
                Loading chart...
              </div>
            ) : chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{
                    top: 10,
                    right: 15,
                    left: -15,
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
                        stopOpacity={0.25}
                      />

                      <stop
                        offset="95%"
                        stopColor="#365b47"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e7e9df"
                  />

                  <XAxis
                    dataKey="monthLabel"
                    tick={{ fill: "#858779", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    allowDecimals={false}
                    domain={[0, maxCustomers]}
                    tick={{ fill: "#858779", fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #e7e9df",
                      fontSize: "13px",
                    }}
                    formatter={(value) => [
                      `${formatNumber(value)} customers`,
                      "New Customers",
                    ]}
                  />

                  <Area
                    type="monotone"
                    dataKey="total_customers"
                    stroke="#365b47"
                    strokeWidth={3}
                    fill="url(#customerGrowthGradient)"
                    activeDot={{ r: 6 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-[#858779]">
                No customer growth data available.
              </div>
            )}

          </div>
        </section>

        {/* SUMMARY AND DISTRIBUTION */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

          {/* MONTHLY SUMMARY */}
          <section className="bg-white rounded-2xl border border-[#e7e9df] p-5 shadow-sm">

            <div className="flex items-center gap-2 mb-5">
              <FiTrendingUp className="text-[#365b47]" size={20} />

              <h2 className="font-bold text-[#284333]">
                Customer Growth Summary
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3">

              <div className="bg-[#f5f7f2] rounded-xl p-4">
                <p className="text-xs text-[#858779]">
                  New This Month
                </p>

                <p className="text-2xl font-bold text-[#284333] mt-2">
                  {formatNumber(newThisMonth)}
                </p>
              </div>

              <div className="bg-[#f5f7f2] rounded-xl p-4">
                <p className="text-xs text-[#858779]">
                  New Last Month
                </p>

                <p className="text-2xl font-bold text-[#284333] mt-2">
                  {formatNumber(newLastMonth)}
                </p>
              </div>

            </div>

            <div className="mt-4 flex items-center gap-2 text-sm">

              {growthDifference >= 0 ? (
                <FiTrendingUp className="text-green-600" />
              ) : (
                <FiTrendingDown className="text-red-600" />
              )}

              <span
                className={
                  growthDifference >= 0
                    ? "text-green-700 font-semibold"
                    : "text-red-600 font-semibold"
                }
              >
                {growthDifference > 0 ? "+" : ""}
                {growthDifference} customers
              </span>

              <span className="text-[#858779]">
                compared with last month
              </span>

            </div>

            <p className="text-xs text-[#858779] mt-2">
              {newLastMonth > 0
                ? `${growthPercentage}% change compared with last month.`
                : newThisMonth > 0
                  ? "There were no new customers last month."
                  : "No new customer registrations in either month."}
            </p>

          </section>

          {/* STATUS DISTRIBUTION */}
          <section className="bg-white rounded-2xl border border-[#e7e9df] p-5 shadow-sm">

            <div className="flex items-center gap-2 mb-5">
              <FiBarChart2 className="text-[#365b47]" size={20} />

              <h2 className="font-bold text-[#284333]">
                Customer Status Distribution
              </h2>
            </div>

            {[
              {
                label: "Active Customers",
                value: distribution.active_customers,
                color: "bg-[#365b47]",
              },
              {
                label: "Inactive Customers",
                value: distribution.inactive_customers,
                color: "bg-orange-400",
              },
            ].map((item) => {
              const total = Number(distribution.total_customers) || 0;
              const value = Number(item.value) || 0;

              const percentage =
                total > 0 ? (value / total) * 100 : 0;

              return (
                <div key={item.label} className="mb-5">

                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-[#858779]">
                      {item.label}
                    </span>

                    <span className="font-semibold text-[#284333]">
                      {formatNumber(value)} ({percentage.toFixed(1)}%)
                    </span>
                  </div>

                  <div className="w-full h-3 bg-[#eef0e9] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${item.color}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>

                </div>
              );
            })}

            <div className="pt-3 border-t border-[#e7e9df] flex justify-between">
              <span className="text-sm text-[#858779]">
                Total Customers
              </span>

              <span className="font-bold text-[#284333]">
                {formatNumber(distribution.total_customers)}
              </span>
            </div>

          </section>

        </div>

        {/* TOP CUSTOMERS */}
        <section className="bg-white rounded-2xl border border-[#e7e9df] p-5 shadow-sm">

          <div className="flex items-center gap-2 mb-5">
            <FiShoppingBag className="text-[#365b47]" size={20} />

            <div>
              <h2 className="font-bold text-[#284333] text-lg">
                Top 5 Customers
              </h2>

              <p className="text-sm text-[#858779] mt-1">
                Customers ranked by total orders.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">

            <table className="w-full text-sm min-w-[500px]">

              <thead>
                <tr className="border-b border-[#e7e9df] text-left text-[#858779]">
                  <th className="py-3 px-3 font-medium">Customer</th>
                  <th className="py-3 px-3 font-medium">Email</th>
                  <th className="py-3 px-3 font-medium text-right">
                    Total Orders
                  </th>
                </tr>
              </thead>

              <tbody>

                {(analytics?.top_customers || []).map(
                  (customer, index) => (
                    <tr
                      key={customer.id}
                      className="border-b border-[#f0f1eb] last:border-0"
                    >

                      <td className="py-4 px-3">
                        <div className="flex items-center gap-3">

                          {customer.avatar_url ? (
                            <img
                              src={customer.avatar_url}
                              alt={customer.name}
                              className="w-10 h-10 rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-[#eaf0e9] text-[#284333] flex items-center justify-center font-semibold">
                              {getInitials(customer.name)}
                            </div>
                          )}

                          <div>
                            <p className="font-semibold text-[#284333]">
                              {customer.name}
                            </p>

                            <p className="text-xs text-[#858779]">
                              Rank #{index + 1}
                            </p>
                          </div>

                        </div>
                      </td>

                      <td className="py-4 px-3 text-[#858779]">
                        {customer.email}
                      </td>

                      <td className="py-4 px-3 text-right">
                        <span className="inline-flex items-center justify-center min-w-10 px-3 py-1.5 rounded-lg bg-[#eaf0e9] text-[#284333] font-semibold">
                          {formatNumber(customer.total_orders)}
                        </span>
                      </td>

                    </tr>
                  )
                )}

              </tbody>

            </table>

            {!loadingAnalytics &&
              (!analytics?.top_customers ||
                analytics.top_customers.length === 0) && (
                <div className="text-center py-10 text-sm text-[#858779]">
                  No customer order data available yet.
                </div>
              )}

          </div>
        </section>

      </div>
    </AdminLayout>
  );
}
