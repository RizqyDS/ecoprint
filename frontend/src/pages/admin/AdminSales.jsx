import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiDollarSign,
  FiShoppingBag,
  FiTrendingUp,
  FiCreditCard,
  FiRefreshCw,
  FiPackage,
  FiCalendar,
  FiAlertCircle,
} from "react-icons/fi";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";

import { Line, Bar } from "react-chartjs-2";
import AdminLayout from "../../components/admin/AdminLayout";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Tooltip,
  Legend,
  Filler
);

const API_URL = "http://localhost:5001/api";

const formatCurrency = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);

const formatDate = (date) => {
  if (!date) return "-";

  return new Date(date).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getOrderDate = (order) => {
  const date = new Date(order.created_at);
  return Number.isNaN(date.getTime()) ? null : date;
};

const getStatusStyle = (status) => {
  const styles = {
    completed: "bg-green-100 text-green-700",
    shipped: "bg-blue-100 text-blue-700",
    processing: "bg-purple-100 text-purple-700",
    confirmed: "bg-indigo-100 text-indigo-700",
    pending: "bg-yellow-100 text-yellow-700",
    cancelled: "bg-red-100 text-red-700",
    paid: "bg-green-100 text-green-700",
    unpaid: "bg-orange-100 text-orange-700",
  };

  return styles[String(status || "").toLowerCase()] ||
    "bg-gray-100 text-gray-600";
};

const getPeriodStart = (period) => {
  const date = new Date();
  date.setHours(0, 0, 0, 0);

  if (period === "7") {
    date.setDate(date.getDate() - 6);
  } else if (period === "30") {
    date.setDate(date.getDate() - 29);
  } else if (period === "90") {
    date.setDate(date.getDate() - 89);
  } else if (period === "12") {
    date.setMonth(date.getMonth() - 11);
    date.setDate(1);
  } else {
    return null;
  }

  return date;
};

const getChartData = (orders, period) => {
  const now = new Date();
  let buckets = [];

  if (period === "7" || period === "30" || period === "90") {
    const days = Number(period);

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(now);
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - i);

      const key = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
      ].join("-");

      buckets.push({
        key,
        label: date.toLocaleDateString("id-ID", {
          day: "numeric",
          month: "short",
        }),
        revenue: 0,
        orders: 0,
      });
    }
  } else {
    const earliestOrder = orders
      .map(getOrderDate)
      .filter(Boolean)
      .sort((a, b) => a - b)[0];

    const start = period === "12"
      ? new Date(now.getFullYear(), now.getMonth() - 11, 1)
      : earliestOrder
        ? new Date(earliestOrder.getFullYear(), earliestOrder.getMonth(), 1)
        : new Date(now.getFullYear(), now.getMonth() - 11, 1);

    const current = new Date(start.getFullYear(), start.getMonth(), 1);

    while (current <= now) {
      const key = `${current.getFullYear()}-${String(
        current.getMonth() + 1
      ).padStart(2, "0")}`;

      buckets.push({
        key,
        label: current.toLocaleDateString("id-ID", {
          month: "short",
          year: "2-digit",
        }),
        revenue: 0,
        orders: 0,
      });

      current.setMonth(current.getMonth() + 1);
    }
  }

  orders.forEach((order) => {
    const date = getOrderDate(order);
    if (!date) return;

    const key =
      period === "7" || period === "30" || period === "90"
        ? [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0"),
          ].join("-")
        : `${date.getFullYear()}-${String(
            date.getMonth() + 1
          ).padStart(2, "0")}`;

    const bucket = buckets.find((item) => item.key === key);
    if (!bucket) return;

    if (order.order_status !== "cancelled") {
      bucket.orders += 1;
    }

    if (
      order.payment_status === "paid" &&
      order.order_status !== "cancelled"
    ) {
      bucket.revenue += Number(order.total) || 0;
    }
  });

  return buckets;
};

function StatCard({ title, value, subtitle, icon: Icon, color }) {
  return (
    <div className="bg-white rounded-2xl border border-[#e8e9e1] p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-[#858779]">{title}</p>
          <h3 className="text-xl lg:text-2xl font-bold text-[#284333] mt-2 break-words">
            {value}
          </h3>
          <p className="text-xs text-[#858779] mt-2">{subtitle}</p>
        </div>

        <div className={`p-3 rounded-xl ${color}`}>
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}

export default function AdminSales() {
  const [orders, setOrders] = useState([]);
  const [period, setPeriod] = useState("30");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("arkaz-token");

      const response = await fetch(`${API_URL}/orders/admin/all`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Gagal mengambil data penjualan.");
      }

      setOrders(Array.isArray(result.orders) ? result.orders : []);
    } catch (err) {
      setError(err.message || "Terjadi kesalahan saat mengambil data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchOrders();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchOrders]);

  const filteredOrders = useMemo(() => {
    const start = getPeriodStart(period);

    return orders.filter((order) => {
      const date = getOrderDate(order);

      if (!date) return false;
      return !start || date >= start;
    });
  }, [orders, period]);

  const paidOrders = useMemo(
    () =>
      filteredOrders.filter(
        (order) =>
          order.payment_status === "paid" &&
          order.order_status !== "cancelled"
      ),
    [filteredOrders]
  );

  const totalRevenue = paidOrders.reduce(
    (total, order) => total + (Number(order.total) || 0),
    0
  );

  const totalOrders = filteredOrders.filter(
    (order) => order.order_status !== "cancelled"
  ).length;

  const unpaidOrders = filteredOrders.filter(
    (order) =>
      order.payment_status !== "paid" &&
      order.order_status !== "cancelled"
  );

  const averageOrderValue =
    paidOrders.length > 0 ? totalRevenue / paidOrders.length : 0;

  const chartBuckets = useMemo(
    () => getChartData(filteredOrders, period),
    [filteredOrders, period]
  );

  const revenueChartData = {
    labels: chartBuckets.map((item) => item.label),
    datasets: [
      {
        label: "Pendapatan",
        data: chartBuckets.map((item) => item.revenue),
        borderColor: "#365b47",
        backgroundColor: "rgba(54, 91, 71, 0.12)",
        fill: true,
        tension: 0.4,
        pointRadius: 3,
        pointHoverRadius: 6,
      },
    ],
  };

  const ordersChartData = {
    labels: chartBuckets.map((item) => item.label),
    datasets: [
      {
        label: "Jumlah Pesanan",
        data: chartBuckets.map((item) => item.orders),
        backgroundColor: "#78947e",
        borderRadius: 6,
        maxBarThickness: 35,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: "#284333",
        padding: 12,
      },
    },
    scales: {
      x: {
        grid: {
          display: false,
        },
        ticks: {
          color: "#858779",
          maxTicksLimit: 10,
        },
      },
      y: {
        beginAtZero: true,
        grid: {
          color: "#f0f0eb",
        },
        ticks: {
          color: "#858779",
        },
      },
    },
  };

  const revenueChartOptions = {
    ...chartOptions,
    scales: {
      ...chartOptions.scales,
      y: {
        ...chartOptions.scales.y,
        ticks: {
          color: "#858779",
          callback: (value) =>
            `Rp${Number(value).toLocaleString("id-ID")}`,
        },
      },
    },
  };

  const topProducts = useMemo(() => {
    const productMap = {};

    paidOrders.forEach((order) => {
      (order.items || []).forEach((item) => {
        const name = item.product_name || "Produk tidak diketahui";

        if (!productMap[name]) {
          productMap[name] = {
            name,
            quantity: 0,
            revenue: 0,
          };
        }

        const quantity = Number(item.quantity) || 0;
        const price = Number(item.product_price) || 0;

        productMap[name].quantity += quantity;
        productMap[name].revenue +=
          Number(item.subtotal) || price * quantity;
      });
    });

    return Object.values(productMap)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);
  }, [paidOrders]);

  const recentOrders = useMemo(
    () =>
      [...filteredOrders]
        .sort(
          (a, b) =>
            (getOrderDate(b)?.getTime() || 0) -
            (getOrderDate(a)?.getTime() || 0)
        )
        .slice(0, 10),
    [filteredOrders]
  );

  const periodLabel = {
    "7": "7 hari terakhir",
    "30": "30 hari terakhir",
    "90": "90 hari terakhir",
    "12": "12 bulan terakhir",
    all: "Semua periode",
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-sm text-[#858779] mb-1">
              Admin / Reports
            </p>
            <h1 className="text-2xl md:text-3xl font-bold text-[#284333]">
              Sales & Reports
            </h1>
            <p className="text-sm text-[#858779] mt-1">
              Pantau performa penjualan dan transaksi Arkaz Studio.
            </p>
          </div>

          <button
            onClick={fetchOrders}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#284333] text-white text-sm font-medium hover:bg-[#365b47] disabled:opacity-60 transition"
          >
            <FiRefreshCw className={loading ? "animate-spin" : ""} />
            Refresh Data
          </button>
        </div>

        {/* Filter */}
        <div className="bg-white border border-[#e8e9e1] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2 text-[#284333]">
            <FiCalendar />
            <span className="text-sm font-semibold">Periode Laporan</span>
          </div>

          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="w-full sm:w-56 border border-[#deded3] rounded-xl px-4 py-2.5 text-sm text-[#284333] bg-white outline-none focus:ring-2 focus:ring-[#78947e]"
          >
            <option value="7">7 hari terakhir</option>
            <option value="30">30 hari terakhir</option>
            <option value="90">90 hari terakhir</option>
            <option value="12">12 bulan terakhir</option>
            <option value="all">Semua periode</option>
          </select>
        </div>

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3 text-red-700">
            <FiAlertCircle className="mt-0.5 shrink-0" />
            <div className="flex-1">
              <p className="font-semibold text-sm">
                Gagal memuat laporan
              </p>
              <p className="text-sm mt-1">{error}</p>
            </div>
            <button
              onClick={fetchOrders}
              className="text-sm font-semibold underline"
            >
              Coba lagi
            </button>
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl border border-[#e8e9e1] p-12 text-center">
            <FiRefreshCw className="animate-spin mx-auto text-3xl text-[#365b47]" />
            <p className="text-sm text-[#858779] mt-3">
              Memuat laporan penjualan...
            </p>
          </div>
        ) : (
          <>
            {/* Statistics */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <StatCard
                title="Total Pendapatan"
                value={formatCurrency(totalRevenue)}
                subtitle="Dari transaksi yang sudah dibayar"
                icon={FiDollarSign}
                color="bg-green-100 text-green-700"
              />

              <StatCard
                title="Total Pesanan"
                value={totalOrders.toLocaleString("id-ID")}
                subtitle="Tidak termasuk pesanan dibatalkan"
                icon={FiShoppingBag}
                color="bg-blue-100 text-blue-700"
              />

              <StatCard
                title="Pesanan Belum Dibayar"
                value={unpaidOrders.length.toLocaleString("id-ID")}
                subtitle="Menunggu pembayaran"
                icon={FiCreditCard}
                color="bg-orange-100 text-orange-700"
              />

              <StatCard
                title="Rata-rata Transaksi"
                value={formatCurrency(averageOrderValue)}
                subtitle="Berdasarkan pesanan yang sudah dibayar"
                icon={FiTrendingUp}
                color="bg-purple-100 text-purple-700"
              />
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
              <div className="bg-white rounded-2xl border border-[#e8e9e1] p-5 shadow-sm">
                <div className="mb-5">
                  <h2 className="font-bold text-[#284333]">
                    Revenue Overview
                  </h2>
                  <p className="text-xs text-[#858779] mt-1">
                    Pendapatan berdasarkan {periodLabel[period]}
                  </p>
                </div>

                <div className="h-72">
                  <Line
                    data={revenueChartData}
                    options={revenueChartOptions}
                  />
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-[#e8e9e1] p-5 shadow-sm">
                <div className="mb-5">
                  <h2 className="font-bold text-[#284333]">
                    Orders Overview
                  </h2>
                  <p className="text-xs text-[#858779] mt-1">
                    Jumlah pesanan berdasarkan {periodLabel[period]}
                  </p>
                </div>

                <div className="h-72">
                  <Bar data={ordersChartData} options={chartOptions} />
                </div>
              </div>
            </div>

            {/* Top products and payment summary */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
              <div className="xl:col-span-2 bg-white rounded-2xl border border-[#e8e9e1] p-5 shadow-sm">
                <div className="mb-5">
                  <h2 className="font-bold text-[#284333]">
                    Top Selling Products
                  </h2>
                  <p className="text-xs text-[#858779] mt-1">
                    Produk terlaris berdasarkan jumlah unit terjual.
                  </p>
                </div>

                {topProducts.length === 0 ? (
                  <div className="py-10 text-center">
                    <FiPackage className="mx-auto text-3xl text-[#a6a99c]" />
                    <p className="text-sm text-[#858779] mt-3">
                      Belum ada data produk terjual.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {topProducts.map((product, index) => (
                      <div
                        key={product.name}
                        className="flex items-center gap-3"
                      >
                        <div className="w-9 h-9 rounded-xl bg-[#edf1e9] flex items-center justify-center text-sm font-bold text-[#365b47] shrink-0">
                          {index + 1}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-[#284333] truncate">
                            {product.name}
                          </p>
                          <p className="text-xs text-[#858779] mt-1">
                            {product.quantity} unit terjual
                          </p>
                        </div>

                        <p className="text-sm font-semibold text-[#365b47] text-right">
                          {formatCurrency(product.revenue)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-[#e8e9e1] p-5 shadow-sm">
                <h2 className="font-bold text-[#284333]">
                  Payment Summary
                </h2>
                <p className="text-xs text-[#858779] mt-1 mb-5">
                  Status pembayaran periode ini.
                </p>

                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-green-50">
                    <p className="text-xs text-green-700">
                      Sudah dibayar
                    </p>
                    <p className="text-2xl font-bold text-green-800 mt-1">
                      {paidOrders.length}
                    </p>
                    <p className="text-xs text-green-700 mt-1">
                      {formatCurrency(totalRevenue)}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-orange-50">
                    <p className="text-xs text-orange-700">
                      Belum dibayar
                    </p>
                    <p className="text-2xl font-bold text-orange-800 mt-1">
                      {unpaidOrders.length}
                    </p>
                    <p className="text-xs text-orange-700 mt-1">
                      Termasuk pesanan yang menunggu pembayaran
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent transactions */}
            <div className="bg-white rounded-2xl border border-[#e8e9e1] shadow-sm overflow-hidden">
              <div className="p-5 border-b border-[#eeefe9]">
                <h2 className="font-bold text-[#284333]">
                  Recent Transactions
                </h2>
                <p className="text-xs text-[#858779] mt-1">
                  10 transaksi terbaru pada periode yang dipilih.
                </p>
              </div>

              {recentOrders.length === 0 ? (
                <div className="p-10 text-center">
                  <FiShoppingBag className="mx-auto text-3xl text-[#a6a99c]" />
                  <p className="text-sm text-[#858779] mt-3">
                    Belum ada transaksi pada periode ini.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[750px] text-sm">
                    <thead className="bg-[#f8f9f5] text-[#858779]">
                      <tr>
                        <th className="text-left px-5 py-3 font-semibold">
                          Order
                        </th>
                        <th className="text-left px-5 py-3 font-semibold">
                          Customer
                        </th>
                        <th className="text-left px-5 py-3 font-semibold">
                          Date
                        </th>
                        <th className="text-left px-5 py-3 font-semibold">
                          Total
                        </th>
                        <th className="text-left px-5 py-3 font-semibold">
                          Payment
                        </th>
                        <th className="text-left px-5 py-3 font-semibold">
                          Status
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-[#eeefe9]">
                      {recentOrders.map((order) => (
                        <tr
                          key={order.id}
                          className="hover:bg-[#fafbf8] transition"
                        >
                          <td className="px-5 py-4 font-semibold text-[#284333]">
                            {order.order_number || `#${order.id}`}
                          </td>

                          <td className="px-5 py-4 text-[#555b50]">
                            {order.customer_name || "-"}
                          </td>

                          <td className="px-5 py-4 text-[#858779]">
                            {formatDate(order.created_at)}
                          </td>

                          <td className="px-5 py-4 font-semibold text-[#284333]">
                            {formatCurrency(order.total)}
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${getStatusStyle(
                                order.payment_status
                              )}`}
                            >
                              {order.payment_status || "unknown"}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-semibold capitalize ${getStatusStyle(
                                order.order_status
                              )}`}
                            >
                              {order.order_status || "unknown"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
