import { useMemo } from "react";
import { Link } from "react-router-dom";

import {
  FiDownload,
  FiCalendar,
  FiChevronDown,
  FiArrowUpRight,
  FiExternalLink,
} from "react-icons/fi";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
} from "chart.js";

import { Line } from "react-chartjs-2";

import AdminLayout from "../../components/admin/AdminLayout";
import productsData from "../../data/products";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend
);

// CURRENCY FORMAT
const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

// SAMPLE DAILY SALES
const salesData = [
  0, 180, 320, 270, 150, 420, 360, 550, 470,
  650, 590, 850, 720, 950, 870, 1050, 960, 1200,
];

const previousSalesData = [
  0, 150, 280, 240, 170, 620, 530, 680, 520,
  760, 900, 820, 700, 980, 1080, 960, 1120, 1150,
];

const salesLabels = [
  "Oct 1", "Oct 2", "Oct 3", "Oct 4", "Oct 5",
  "Oct 6", "Oct 7", "Oct 8", "Oct 9", "Oct 10",
  "Oct 11", "Oct 12", "Oct 13", "Oct 14",
  "Oct 15", "Oct 16", "Oct 17", "Oct 18",
];

// SAMPLE COLLECTION DATA
const collectionData = [
  {
    name: "Wear & Carry",
    amount: 6742,
    percentage: 54,
    color: "#284d3b",
  },
  {
    name: "Home & Living",
    amount: 3996,
    percentage: 32,
    color: "#91a184",
  },
  {
    name: "Paper & Gifts",
    amount: 1748,
    percentage: 14,
    color: "#c4b79c",
  },
];

// SAMPLE BESTSELLING PRODUCTS
const bestsellingData = [
  {
    id: 1,
    sold: 64,
    revenue: 4352,
    available: 8,
  },
  {
    id: 2,
    sold: 48,
    revenue: 2016,
    available: 24,
  },
  {
    id: 3,
    sold: 37,
    revenue: 1998,
    available: 12,
  },
];

export default function AdminSales() {
  const products = productsData;

  // MATCH PRODUCT DATA
  const bestsellingProducts = useMemo(() => {
    return bestsellingData.map((item) => {
      const product = products.find(
        (product) => product.id === item.id
      );

      return product
        ? { ...product, ...item }
        : null;
    }).filter(Boolean);
  }, [products]);

  // SALES CHART DATA
  const chartData = {
    labels: salesLabels,

    datasets: [
      {
        label: "This period",
        data: salesData,
        borderColor: "#284d3b",
        backgroundColor: "transparent",
        borderWidth: 2.5,
        tension: 0.4,
        pointRadius: 0,
        pointHoverRadius: 5,
        pointHoverBackgroundColor: "#284d3b",
      },
      {
        label: "Previous period",
        data: previousSalesData,
        borderColor: "#b9c9aa",
        backgroundColor: "transparent",
        borderWidth: 1.5,
        borderDash: [4, 4],
        tension: 0.4,
        pointRadius: 0,
        pointHoverRadius: 4,
      },
    ],
  };

  const chartOptions = {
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
          label: (context) => {
            return ` ${context.dataset.label}: ${formatCurrency(context.raw)}`;
          },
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
            size: 10,
          },

          maxTicksLimit: 7,
          maxRotation: 0,
        },
      },

      y: {
        min: 0,
        max: 1200,

        border: {
          display: false,
        },

        grid: {
          color: "#e4e5dc",
        },

        ticks: {
          stepSize: 300,
          color: "#858779",
          font: {
            size: 10,
          },

          callback: (value) => {
            if (value >= 1000) {
              return `$${(value / 1000).toFixed(1)}k`;
            }

            return `$${value}`;
          },
        },
      },
    },
  };

  // EXPORT CSV
  const exportCSV = (filename, rows) => {
    const csvContent = rows
      .map((row) =>
        row.map((value) => {
          const safeValue = String(value ?? "").replace(/"/g, '""');
          return `"${safeValue}"`;
        }).join(",")
      )
      .join("\n");

    const blob = new Blob(
      ["\uFEFF" + csvContent],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    link.click();

    URL.revokeObjectURL(url);
  };

  const exportSalesReport = () => {
    exportCSV("arkaz-sales-report.csv", [
      ["Sales Report", "October 1 - 18, 2026"],
      [],
      ["Metric", "Value"],
      ["Gross Sales", 12780],
      ["Discounts", -198],
      ["Returns", -96],
      ["Net Sales", 12486],
      ["Orders & Bookings", 186],
      ["Average Order Value", 67.13],
      ["Returning Customers", "32%"],
    ]);
  };

  const exportProductReport = () => {
    exportCSV("arkaz-product-performance.csv", [
      ["Product", "Unit Price", "Pieces Sold", "Gross Sales", "Available"],
      ...bestsellingProducts.map((product) => [
        product.name,
        product.price,
        product.sold,
        product.revenue,
        product.available,
      ]),
    ]);
  };

  const exportCustomerReport = () => {
    exportCSV("arkaz-customer-insights.csv", [
      ["Metric", "Value"],
      ["Total Customers", 186],
      ["New Customers", 126],
      ["Returning Customers", 60],
      ["Returning Customer Rate", "32%"],
    ]);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">

        {/* PAGE HEADER */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">

          <div>
            <h1 className="text-3xl lg:text-4xl font-primary text-[#284333]">
              Sales & reports
            </h1>

            <p className="text-sm text-[#858779] mt-2">
              A thoughtful view of what's growing. Oct 1 – 18, 2026.
            </p>
          </div>

          <button
            onClick={exportSalesReport}
            className="flex items-center justify-center gap-2 bg-[#284d3b] text-white px-5 py-3 rounded text-sm hover:bg-[#365b47] transition"
          >
            Export report
            <FiDownload size={15} />
          </button>

        </div>

        {/* TABS AND FILTERS */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">

          <div className="flex items-center gap-6 border-b border-[#deded3] overflow-x-auto">

            <button className="text-sm text-[#284d3b] font-semibold border-b-2 border-[#426653] pb-3 whitespace-nowrap">
              Sales overview
            </button>

            <Link
              to="/admin/products"
              className="text-sm text-[#858779] hover:text-[#284d3b] pb-3 whitespace-nowrap"
            >
              Products
            </Link>

            <Link
              to="/admin/customers"
              className="text-sm text-[#858779] hover:text-[#284d3b] pb-3 whitespace-nowrap"
            >
              Customers
            </Link>

            <button
              onClick={exportSalesReport}
              className="text-sm text-[#858779] hover:text-[#284d3b] pb-3 whitespace-nowrap"
            >
              Saved reports
            </button>

          </div>

          <div className="flex flex-wrap items-center gap-2">

            <button className="flex items-center gap-2 bg-[#fffefa] border border-[#deded3] px-3 py-2.5 rounded text-xs text-[#284d3b]">
              Oct 1 – 18, 2026
              <FiCalendar size={14} />
            </button>

            <button className="flex items-center gap-2 bg-[#fffefa] border border-[#deded3] px-3 py-2.5 rounded text-xs text-[#284d3b]">
              Compare period
              <FiChevronDown size={14} />
            </button>

          </div>

        </div>

        {/* STATISTICS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

          {[
            {
              label: "Total sales",
              value: "$12,486",
              growth: "18.6%",
              description: "vs. previous period",
            },
            {
              label: "Orders & bookings",
              value: "186",
              growth: "12.4%",
              description: "vs. previous period",
            },
            {
              label: "Average order value",
              value: "$67.13",
              growth: "5.5%",
              description: "vs. previous period",
            },
            {
              label: "Returning customers",
              value: "32%",
              growth: "4.1 pts",
              description: "vs. previous period",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="bg-[#fffefa] border border-[#deded3] rounded p-5"
            >
              <p className="text-xs text-[#858779]">
                {item.label}
              </p>

              <h2 className="text-2xl lg:text-3xl text-[#284333] mt-2">
                {item.value}
              </h2>

              <div className="flex items-center gap-1 mt-3 text-[10px] text-[#426653]">
                <FiArrowUpRight size={13} />
                {item.growth} {item.description}
              </div>
            </div>
          ))}

        </div>

        {/* SALES CHART AND COLLECTION */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">

          {/* SALES OVER TIME */}
          <div className="xl:col-span-2 bg-[#fffefa] border border-[#deded3] rounded p-5">

            <div className="flex items-center justify-between mb-5">
              <h2 className="font-semibold text-[#284333] text-sm">
                Sales over time
              </h2>

              <button className="flex items-center gap-1 text-xs text-[#858779]">
                Daily
                <FiChevronDown size={12} />
              </button>
            </div>

            {/* CHART LEGEND */}
            <div className="flex items-center gap-5 mb-4">

              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#284d3b]" />
                <span className="text-[10px] text-[#526354]">
                  This period
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="w-4 border-t border-dashed border-[#91a184]" />
                <span className="text-[10px] text-[#858779]">
                  Previous period
                </span>
              </div>

            </div>

            <div className="w-full h-56">
              <Line
                data={chartData}
                options={chartOptions}
              />
            </div>

          </div>

          {/* SALES BY COLLECTION */}
          <div className="bg-[#fffefa] border border-[#deded3] rounded p-5">

            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-[#284333] text-sm">
                Sales by collection
              </h2>

              <span className="text-[10px] text-[#858779]">
                Net sales
              </span>
            </div>

            <h3 className="text-3xl font-primary text-[#284333] mt-5 mb-5">
              $12,486
            </h3>

            <div className="space-y-5">

              {collectionData.map((item) => (
                <div key={item.name}>

                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs text-[#526354]">
                      {item.name}
                    </span>

                    <span className="text-[10px] text-[#858779]">
                      {formatCurrency(item.amount)} · {item.percentage}%
                    </span>
                  </div>

                  <div className="w-full h-1.5 bg-[#f0f1e9] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${item.percentage}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>

                </div>
              ))}

            </div>

          </div>

        </div>

        {/* SALES SUMMARY AND DELIVERY */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

          {/* SALES SUMMARY */}
          <div className="bg-[#fffefa] border border-[#deded3] rounded p-5">

            <div className="flex justify-between items-center mb-5">
              <h2 className="font-semibold text-sm text-[#284333]">
                Sales summary
              </h2>

              <span className="text-[10px] text-[#858779]">
                USD · Taxes included
              </span>
            </div>

            <div className="space-y-3">

              {[
                ["Gross sales", "$12,780.00"],
                ["Discounts", "−$198.00"],
                ["Returns", "−$96.00"],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="text-[#858779]">{label}</span>
                  <span className="text-[#526354]">{value}</span>
                </div>
              ))}

            </div>

            <div className="flex items-center justify-between border-t border-[#deded3] mt-4 pt-4">
              <span className="font-semibold text-xs text-[#284333]">
                Net sales
              </span>

              <span className="text-lg text-[#284d3b] font-semibold">
                $12,486.00
              </span>
            </div>

            <p className="text-[10px] text-[#858779] mt-4">
              Product sales after discounts and returns. Delivery charges are excluded.
            </p>

          </div>

          {/* DELIVERY METHOD */}
          <div className="bg-[#fffefa] border border-[#deded3] rounded p-5">

            <div className="flex items-center justify-between mb-5">
              <h2 className="font-semibold text-sm text-[#284333]">
                Orders by delivery method
              </h2>

              <span className="text-[10px] text-[#858779]">
                186 orders
              </span>
            </div>

            {/* DELIVERY BAR */}
            <div className="flex gap-1.5 h-4 mb-4">
              <div className="bg-[#284d3b] rounded-sm" style={{ width: "83%" }} />
              <div className="bg-[#91a184] rounded-sm" style={{ width: "17%" }} />
            </div>

            <div className="grid grid-cols-2 gap-5">

              <div>
                <p className="text-[10px] text-[#858779]">
                  Standard delivery
                </p>

                <h3 className="text-3xl font-primary text-[#284333] mt-2">
                  154
                </h3>

                <p className="text-[10px] text-[#426653]">
                  83% of orders
                </p>
              </div>

              <div>
                <p className="text-[10px] text-[#858779]">
                  Studio pickup
                </p>

                <h3 className="text-3xl font-primary text-[#284333] mt-2">
                  32
                </h3>

                <p className="text-[10px] text-[#426653]">
                  17% of orders
                </p>
              </div>

            </div>

            <p className="text-[10px] text-[#858779] mt-5 leading-relaxed">
              Studio pickup brings your local community a little closer.
              Tangerang studio · Free.
            </p>

          </div>

        </div>

        {/* BESTSELLING PRODUCTS */}
        <div className="bg-[#fffefa] border border-[#deded3] rounded overflow-hidden">

          <div className="flex items-center justify-between p-5">
            <h2 className="font-semibold text-sm text-[#284333]">
              Bestselling products
            </h2>

            <Link
              to="/admin/products"
              className="flex items-center gap-1 text-[10px] text-[#858779] hover:text-[#284d3b]"
            >
              View product report
              <FiExternalLink size={12} />
            </Link>
          </div>

          <div className="overflow-x-auto">

            <table className="w-full text-left whitespace-nowrap">

              <thead className="bg-[#f0f1e9] text-[10px] text-[#858779]">
                <tr>
                  <th className="px-5 py-3 font-normal">Product</th>
                  <th className="px-5 py-3 font-normal">Unit price</th>
                  <th className="px-5 py-3 font-normal">Pieces sold</th>
                  <th className="px-5 py-3 font-normal">Gross product sales</th>
                  <th className="px-5 py-3 font-normal">Available</th>
                  <th className="px-5 py-3 font-normal"></th>
                </tr>
              </thead>

              <tbody>
                {bestsellingProducts.map((product) => (
                  <tr
                    key={product.id}
                    className="border-b border-[#deded3] hover:bg-[#faf9f4] transition"
                  >

                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={product.image}
                          alt={product.name}
                          className="w-10 h-10 object-cover rounded"
                        />

                        <span className="text-xs text-[#284333]">
                          {product.name}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-3 text-xs text-[#526354]">
                      {formatCurrency(product.price)}
                    </td>

                    <td className="px-5 py-3 text-xs text-[#526354]">
                      {product.sold}
                    </td>

                    <td className="px-5 py-3 text-xs text-[#526354]">
                      {formatCurrency(product.revenue)}
                    </td>

                    <td className="px-5 py-3">
                      <span
                        className={`text-[10px] px-2 py-1 rounded ${
                          product.available <= 8
                            ? "bg-[#f7ecd5] text-[#a56a1c]"
                            : "bg-[#e8eddf] text-[#426653]"
                        }`}
                      >
                        {product.available} in stock
                      </span>
                    </td>

                    <td className="px-5 py-3">
                      <Link
                        to={`/products/${product.id}`}
                        className="text-[#426653] hover:text-[#284333]"
                      >
                        <FiArrowUpRight size={15} />
                      </Link>
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>

          </div>

          <div className="px-5 py-4">
            <p className="text-[10px] text-[#858779]">
              Top 3 of {products.length} products · Oct 1 – 18, 2026
            </p>
          </div>

        </div>

        {/* REPORT DOWNLOADS */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

          {[
            {
              title: "Sales summary",
              description: "Revenue, discounts & returns",
              action: exportSalesReport,
            },
            {
              title: "Product performance",
              description: "Units sold & inventory",
              action: exportProductReport,
            },
            {
              title: "Customer insights",
              description: "New & returning customers",
              action: exportCustomerReport,
            },
          ].map((item) => (
            <button
              key={item.title}
              onClick={item.action}
              className="bg-[#fffefa] border border-[#deded3] rounded p-4 flex items-center justify-between text-left hover:bg-[#f8f8f2] transition"
            >

              <div>
                <p className="text-xs text-[#284333]">
                  {item.title}
                </p>

                <p className="text-[10px] text-[#858779] mt-1">
                  {item.description}
                </p>
              </div>

              <span className="flex items-center gap-1 text-[10px] text-[#426653]">
                CSV
                <FiDownload size={13} />
              </span>

            </button>
          ))}

        </div>

        {/* FOOTER */}
        <div className="flex flex-col sm:flex-row justify-between gap-2 pt-1 pb-2">
          <p className="text-[10px] text-[#858779]">
            © 2026 Arkaz Studio
          </p>

          <p className="text-[10px] text-[#858779]">
            Sample report data · All systems healthy
          </p>
        </div>

      </div>
    </AdminLayout>
  );
}