import { Link } from "react-router-dom";

import {
  FiDollarSign,
  FiShoppingBag,
  FiUsers,
  FiPackage,
  FiArrowUpRight,
  FiArrowRight,
} from "react-icons/fi";

import AdminLayout from "../../components/admin/AdminLayout";
import productsData from "../../data/products";

import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";

import { Doughnut } from "react-chartjs-2";

import {
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
} from "chart.js";

import { Line } from "react-chartjs-2";

ChartJS.register(ArcElement, Tooltip, Legend);

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Filler,
  Tooltip,
  Legend,
);

// SAMPLE DATA
const ordersData = [
  {
    id: "ARK-1008",
    customer: "Sarah Anderson",
    date: "03 Dec 2026",
    total: 125,
    status: "pending",
  },
  {
    id: "ARK-1007",
    customer: "Emily Parker",
    date: "03 Dec 2026",
    total: 85,
    status: "processing",
  },
  {
    id: "ARK-1006",
    customer: "Olivia Martin",
    date: "02 Dec 2026",
    total: 210,
    status: "completed",
  },
  {
    id: "ARK-1005",
    customer: "Sophia Williams",
    date: "02 Dec 2026",
    total: 42,
    status: "shipped",
  },
  {
    id: "ARK-1004",
    customer: "Isabella Brown",
    date: "01 Dec 2026",
    total: 95,
    status: "completed",
  },
];

const customersData = [
  { id: 1, name: "Sarah Anderson" },
  { id: 2, name: "Emily Parker" },
  { id: 3, name: "Olivia Martin" },
  { id: 4, name: "Sophia Williams" },
  { id: 5, name: "Isabella Brown" },
  { id: 6, name: "Charlotte Davis" },
  { id: 7, name: "Amelia Wilson" },
];



// SAMPLE SALES DATA
const salesData = [
  { month: "Jan", sales: 1200 },
  { month: "Feb", sales: 1800 },
  { month: "Mar", sales: 1500 },
  { month: "Apr", sales: 2300 },
  { month: "May", sales: 2000 },
  { month: "Jun", sales: 2800 },
  { month: "Jul", sales: 2400 },
  { month: "Aug", sales: 3200 },
  { month: "Sep", sales: 2900 },
  { month: "Oct", sales: 3800 },
  { month: "Nov", sales: 3400 },
  { month: "Dec", sales: 4200 },
];

// SAMPLE PRODUCT SALES
const productSales = [
  { id: 1, sold: 48 },
  { id: 2, sold: 36 },
  { id: 3, sold: 29 },
  { id: 4, sold: 21 },
  { id: 5, sold: 17 },
];

export default function Dashboard() {
  const products = productsData;

  // CURRENCY FORMAT
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const salesChartData = {
    labels: salesData.map((item) => item.month),

    datasets: [
      {
        label: "Revenue",
        data: salesData.map((item) => item.sales),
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
      },
    ],
  };

  const salesChartOptions = {
    responsive: true,
    maintainAspectRatio: false,

    interaction: {
      intersect: false,
      mode: "index",
    },

    plugins: {
      legend: {
        display: false,
      },

      tooltip: {
        backgroundColor: "#284d3b",
        titleColor: "#fffefa",
        bodyColor: "#fffefa",
        padding: 12,

        callbacks: {
          label: (context) =>
            ` Revenue: ${formatCurrency(context.raw)}`,
        },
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
          color: "#858779",
          font: {
            size: 11,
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
          color: "#858779",
          font: {
            size: 11,
          },
          callback: (value) =>
            "$" + value.toLocaleString("en-US"),
        },
      },
    },
  };

  const inStock = products.filter(
    (product) => Number(product.stock || 0) > 8,
  ).length;

  const lowStock = products.filter(
    (product) =>
      Number(product.stock || 0) > 0 && Number(product.stock || 0) <= 8,
  ).length;

  const outOfStock = products.filter(
    (product) => Number(product.stock || 0) === 0,
  ).length;

  const inventoryChartData = {
    labels: ["In Stock", "Low Stock", "Out of Stock"],
    datasets: [
      {
        data: [inStock, lowStock, outOfStock],
        backgroundColor: ["#426653", "#D6A65D", "#C97970"],
        borderWidth: 0,
        hoverOffset: 5,
      },
    ],
  };

  const inventoryChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "72%",
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        callbacks: {
          label: (context) => ` ${context.label}: ${context.raw} products`,
        },
      },
    },
  };

  // STATISTICS
  const totalProducts = products.length;
  const totalCustomers = customersData.length;
  const totalOrders = ordersData.length;

  const totalRevenue = ordersData
    .filter((order) => order.status === "completed")
    .reduce((total, order) => total + order.total, 0);

  const pendingOrders = ordersData.filter(
    (order) => order.status === "pending",
  ).length;

  const lowStockProducts = products.filter(
    (product) =>
      Number(product.stock || 0) > 0 && Number(product.stock || 0) <= 8,
  );

  // TOP SELLING PRODUCTS
  const topProducts = productSales
    .map((item) => {
      const product = products.find((product) => product.id === item.id);

      return product ? { ...product, sold: item.sold } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.sold - a.sold)
    .slice(0, 4);

  // ORDER STATUS STYLE
  const getStatusStyle = (status) => {
    const styles = {
      pending: "bg-[#f7ecd5] text-[#a56a1c]",
      processing: "bg-blue-100 text-blue-700",
      shipped: "bg-purple-100 text-purple-700",
      completed: "bg-[#e8eddf] text-[#426653]",
    };

    return styles[status] || "bg-gray-100 text-gray-600";
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-4xl font-primary text-[#284333]">
              Welcome back, Admin
            </h1>

            <p className="text-sm text-[#858779] mt-2">
              Here's what's happening with your store today.
            </p>
          </div>

          <Link
            to="/admin/products"
            className="bg-[#284d3b] text-white px-5 py-3 rounded text-sm hover:bg-[#365b47] transition text-center"
          >
            Manage products
          </Link>
        </div>

        {/* STATISTICS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[
            {
              label: "Total revenue",
              value: formatCurrency(totalRevenue),
              note: "From completed sample orders",
              icon: FiDollarSign,
              change: "+12.5%",
              positive: true,
            },
            {
              label: "Total orders",
              value: totalOrders,
              note: `${pendingOrders} orders awaiting confirmation`,
              icon: FiShoppingBag,
              change: "+8.2%",
              positive: true,
            },
            {
              label: "Total customers",
              value: totalCustomers,
              note: "Registered customer records",
              icon: FiUsers,
              change: "+5.4%",
              positive: true,
            },
            {
              label: "Total products",
              value: totalProducts,
              note: `${lowStockProducts.length} products with low stock`,
              icon: FiPackage,
              change: "Inventory",
              positive: null,
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="bg-[#fffefa] border border-[#deded3] rounded p-5"
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs text-[#858779]">{item.label}</p>

                  <Icon size={19} className="text-[#426653]" />
                </div>

                <h2 className="text-2xl lg:text-3xl text-[#284333] mt-3">
                  {item.value}
                </h2>

                <div className="flex items-center gap-1 mt-3">
                  {item.positive === true && (
                    <FiArrowUpRight className="text-[#426653]" size={14} />
                  )}

                  <span
                    className={`text-xs ${
                      item.positive === true
                        ? "text-[#426653]"
                        : "text-[#858779]"
                    }`}
                  >
                    {item.change}
                  </span>

                  <span className="text-xs text-[#858779]">{item.note}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* SALES OVERVIEW AND INVENTORY */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {/* SALES CHART */}
          <div className="xl:col-span-2 bg-[#fffefa] border border-[#deded3] rounded p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-6">
              <div>
                <h2 className="font-semibold text-[#284333]">Sales Overview</h2>

                <p className="text-xs text-[#858779] mt-1">
                  Monthly sales performance
                </p>
              </div>

              <span className="text-xs bg-[#e8eddf] text-[#426653] px-3 py-2 rounded">
                January - December
              </span>
            </div>

            {/* LINE CHART */}
            <div className="w-full h-64">
              <Line data={salesChartData} options={salesChartOptions} />
            </div>

            {/* SALES SUMMARY */}
            <div className="flex justify-between items-center mt-5 pt-4 border-t border-[#deded3]">
              <div>
                <p className="text-xs text-[#858779]">December sales</p>

                <p className="text-xl text-[#284333] font-semibold mt-1">
                  {formatCurrency(salesData[salesData.length - 1].sales)}
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs text-[#858779]">
                <span className="w-5 h-0.5 bg-[#426653]" />
                Monthly revenue
              </div>
            </div>
          </div>

          {/* INVENTORY OVERVIEW */}
          <div className="bg-[#fffefa] border border-[#deded3] rounded p-5">
            <div className="mb-5">
              <h2 className="font-semibold text-[#284333]">
                Inventory Overview
              </h2>

              <p className="text-xs text-[#858779] mt-1">
                Product stock distribution
              </p>
            </div>

            {/* DONUT CHART */}
            <div className="relative w-full h-48 flex items-center justify-center">
              <div className="w-48 h-48">
                <Doughnut
                  data={inventoryChartData}
                  options={inventoryChartOptions}
                />
              </div>

              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-3xl font-semibold text-[#284333]">
                  {totalProducts}
                </span>

                <span className="text-xs text-[#858779]">Total Products</span>
              </div>
            </div>

            {/* LEGEND */}
            <div className="space-y-4 mt-6">
              {[
                {
                  label: "In Stock",
                  value: inStock,
                  color: "#426653",
                },
                {
                  label: "Low Stock",
                  value: lowStock,
                  color: "#D6A65D",
                },
                {
                  label: "Out of Stock",
                  value: outOfStock,
                  color: "#C97970",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />

                    <span className="text-sm text-[#526354]">{item.label}</span>
                  </div>

                  <span className="text-sm font-medium text-[#284333]">
                    {item.value} products
                  </span>
                </div>
              ))}
            </div>

            <Link
              to="/admin/products"
              className="flex items-center justify-between text-sm text-[#426653] mt-6 pt-4 border-t border-[#deded3] hover:text-[#284333]"
            >
              Manage inventory
              <FiArrowRight size={16} />
            </Link>
          </div>
        </div>

        {/* RECENT ORDERS AND TOP PRODUCTS */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          {/* RECENT ORDERS */}
          <div className="xl:col-span-2 bg-[#fffefa] border border-[#deded3] rounded overflow-hidden">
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
                  {ordersData.slice(0, 5).map((order) => (
                    <tr
                      key={order.id}
                      className="border-b border-[#deded3] hover:bg-[#faf9f4] transition"
                    >
                      <td className="px-5 py-4 font-medium text-[#284333]">
                        {order.id}
                      </td>

                      <td className="px-5 py-4 text-[#526354]">
                        {order.customer}
                      </td>

                      <td className="px-5 py-4 text-[#858779]">{order.date}</td>

                      <td className="px-5 py-4 text-[#284333]">
                        {formatCurrency(order.total)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`px-2 py-1 rounded text-xs ${getStatusStyle(order.status)}`}
                        >
                          {order.status.charAt(0).toUpperCase() +
                            order.status.slice(1)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* TOP PRODUCTS */}
          <div className="bg-[#fffefa] border border-[#deded3] rounded p-5">
            <div className="mb-5">
              <h2 className="font-semibold text-[#284333]">
                Top Selling Products
              </h2>

              <p className="text-xs text-[#858779] mt-1">
                Most purchased pieces
              </p>
            </div>

            <div className="space-y-5">
              {topProducts.map((product, index) => (
                <div key={product.id} className="flex items-center gap-3">
                  <span className="text-sm text-[#858779] w-4">
                    {index + 1}
                  </span>

                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-12 h-12 object-cover rounded"
                  />

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#284333] truncate">
                      {product.name}
                    </p>

                    <p className="text-xs text-[#858779] mt-1">
                      {product.sold} pieces sold
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <Link
              to="/admin/products"
              className="flex items-center justify-between text-sm text-[#426653] mt-6 pt-4 border-t border-[#deded3] hover:text-[#284333]"
            >
              View products
              <FiArrowRight size={16} />
            </Link>
          </div>
        </div>

        {/* QUICK ACTIONS */}
        <div className="bg-[#fffefa] border border-[#deded3] rounded p-5">
          <h2 className="font-semibold text-[#284333] mb-4">Quick Actions</h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Link
              to="/admin/products"
              className="flex items-center justify-between border border-[#deded3] rounded p-4 hover:bg-[#f6f5ef] transition"
            >
              <div className="flex items-center gap-3">
                <FiPackage className="text-[#426653]" size={20} />
                <span className="text-sm text-[#284333]">Manage Products</span>
              </div>

              <FiArrowRight className="text-[#858779]" />
            </Link>

            <Link
              to="/admin/orders"
              className="flex items-center justify-between border border-[#deded3] rounded p-4 hover:bg-[#f6f5ef] transition"
            >
              <div className="flex items-center gap-3">
                <FiShoppingBag className="text-[#426653]" size={20} />
                <span className="text-sm text-[#284333]">View Orders</span>
              </div>

              <FiArrowRight className="text-[#858779]" />
            </Link>

            <Link
              to="/admin/customers"
              className="flex items-center justify-between border border-[#deded3] rounded p-4 hover:bg-[#f6f5ef] transition"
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
