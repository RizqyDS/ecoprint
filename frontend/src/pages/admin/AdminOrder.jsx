import { useMemo, useState } from "react";

const initialOrders = [
  {
    id: "EC1048",
    initials: "MR",
    customer: "Maya Rahman",
    product: "Eucalyptus Silk Scarf",
    dispatch: "Oct 21",
    status: "Awaiting payment",
    total: 74,
    delivery: "Standard delivery",
  },
  {
    id: "EC1047",
    initials: "AL",
    customer: "Anna Liu",
    product: "Fern Everyday Tote",
    dispatch: "Oct 20",
    status: "Processing",
    total: 48,
    delivery: "Standard delivery",
  },
  {
    id: "EC1046",
    initials: "JS",
    customer: "James Sullivan",
    product: "Botanical Table Runner",
    dispatch: "Oct 20",
    status: "Processing",
    total: 60,
    delivery: "Studio pickup",
  },
  {
    id: "EC1045",
    initials: "SW",
    customer: "Sofia Wilson",
    product: "Leaf Impression Journal",
    dispatch: "Oct 16",
    status: "Shipped",
    total: 30,
    delivery: "Standard delivery",
  },
  {
    id: "EC1044",
    initials: "DP",
    customer: "Daniel Park",
    product: "Eucalyptus Silk Scarf",
    dispatch: "Oct 12",
    status: "Delivered",
    total: 74,
    delivery: "Standard delivery",
  },
  {
    id: "EC1043",
    initials: "LP",
    customer: "Lila Putri",
    product: "Woodland Linen Cushion",
    dispatch: "Oct 20",
    status: "Ready for pickup",
    total: 48,
    delivery: "Studio pickup",
  },
  {
    id: "EC1042",
    initials: "ET",
    customer: "Emma Taylor",
    product: "Little Leaf Pouch × 2",
    dispatch: "Oct 20",
    status: "Processing",
    total: 62,
    delivery: "Standard delivery",
  },
  {
    id: "EC1041",
    initials: "OC",
    customer: "Oliver Chen",
    product: "Botanical Table Runner",
    dispatch: "Oct 19",
    status: "Awaiting payment",
    total: 60,
    delivery: "Standard delivery",
  },
];

const tabs = [
  "All orders",
  "Awaiting payment",
  "Processing",
  "Shipped",
  "Completed",
];

function StatusBadge({ status }) {
  const styles = {
    "Awaiting payment": "bg-[#f5ead3] text-[#a87931]",
    Processing: "bg-[#e9ebe4] text-[#536b57]",
    Shipped: "bg-[#e5ecdf] text-[#496a4e]",
    Delivered: "bg-[#e5ecdf] text-[#496a4e]",
    "Ready for pickup": "bg-[#e5ecdf] text-[#496a4e]",
  };

  return (
    <span
      className={`inline-block whitespace-nowrap rounded px-2.5 py-1 text-[11px] ${
        styles[status] || "bg-gray-100 text-gray-600"
      }`}
    >
      {status}
    </span>
  );
}

function StatCard({ title, value, description }) {
  return (
    <div className="border border-[#deded3] bg-[#fffefa] rounded-md p-5">
      <p className="text-xs text-[#85877b]">{title}</p>
      <h2 className="text-3xl font-medium text-[#294638] mt-2">
        {value}
      </h2>
      <p className="text-[11px] text-[#476650] mt-3">
        {description}
      </p>
    </div>
  );
}

export default function AdminOrder() {
  const [orders] = useState(initialOrders);
  const [activeTab, setActiveTab] = useState("All orders");
  const [search, setSearch] = useState("");
  const [deliveryFilter, setDeliveryFilter] = useState("All delivery");

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesTab =
        activeTab === "All orders"
          ? true
          : activeTab === "Completed"
          ? ["Delivered"].includes(order.status)
          : order.status === activeTab;

      const searchText = search.toLowerCase();

      const matchesSearch =
        order.id.toLowerCase().includes(searchText) ||
        order.customer.toLowerCase().includes(searchText) ||
        order.product.toLowerCase().includes(searchText);

      const matchesDelivery =
        deliveryFilter === "All delivery" ||
        order.delivery === deliveryFilter;

      return matchesTab && matchesSearch && matchesDelivery;
    });
  }, [orders, activeTab, search, deliveryFilter]);

  const exportOrders = () => {
    const headers = [
      "Order",
      "Customer",
      "Product",
      "Dispatch",
      "Status",
      "Total",
      "Delivery",
    ];

    const rows = filteredOrders.map((order) => [
      order.id,
      order.customer,
      order.product,
      order.dispatch,
      order.status,
      order.total,
      order.delivery,
    ]);

    const csv = [
      headers,
      ...rows,
    ]
      .map((row) =>
        row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "arkaz-orders.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const stats = [
    {
      title: "Orders this period",
      value: "186",
      description: "↗ 12.4% vs. previous period",
    },
    {
      title: "Awaiting fulfillment",
      value: "12",
      description: "3 scheduled to dispatch tomorrow",
    },
    {
      title: "Awaiting payment",
      value: "4",
      description: "$256.00 in reserved products",
    },
    {
      title: "Ready for pickup",
      value: "2",
      description: "Bandung studio · Free pickup",
    },
  ];

  return (
    <div className="min-h-screen bg-[#f2f3ec] text-[#294638] flex">

      {/* SIDEBAR */}
      <aside className="hidden lg:flex w-[225px] bg-[#284d3b] text-[#dce5d9] flex-col shrink-0 min-h-screen px-5 py-7">

        <div className="text-3xl font-primary text-white mb-10">
          ♧ ecoprint
        </div>

        <p className="text-[10px] tracking-wider text-[#a9b9a9] mb-7">
          STUDIO ADMIN
        </p>

        <nav className="space-y-2 text-sm">

          {[
            ["▦", "Overview", "/admin"],
            ["▣", "Orders & bookings", "/admin/orders"],
            ["⬡", "Products", "/admin/products"],
            ["◦", "Customers", "/admin/customers"],
            ["↗", "Sales & reports", "/admin/reports"],
            ["♧", "Discounts", "/admin/discounts"],
          ].map(([icon, label, path]) => (
            <a
              key={label}
              href={path}
              className={`flex items-center gap-3 px-3 py-3 rounded ${
                label === "Orders & bookings"
                  ? "bg-[#426653] text-white"
                  : "hover:bg-[#365b47]"
              }`}
            >
              <span>{icon}</span>
              <span>{label}</span>

              {label === "Orders & bookings" && (
                <span className="ml-auto text-xs">12</span>
              )}
            </a>
          ))}

        </nav>

        <div className="border-t border-[#496957] mt-7 pt-5 space-y-2 text-sm">
          <a href="#" className="block px-3 py-3">⚙ Settings</a>
          <a href="#" className="block px-3 py-3">ⓘ Help & support</a>
          <a href="/" className="block px-3 py-3">↗ Visit storefront</a>
        </div>

        <div className="bg-[#365b47] p-4 rounded mt-8">
          <p className="text-2xl mb-2">♧</p>
          <h3 className="font-primary text-xl text-white">
            Room to grow.
          </h3>
          <p className="text-xs text-[#bdcdbf] mt-2 leading-5">
            Your next botanical collection starts with a single leaf.
          </p>
          <a href="#" className="text-xs text-white block mt-4">
            Add a new product ↗
          </a>
        </div>

        <div className="mt-auto border-t border-[#496957] pt-5 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#e8ecdf] text-[#294638] flex items-center justify-center text-xs">
            NS
          </div>
          <div>
            <p className="text-xs text-white">Nadia Sari</p>
            <p className="text-[10px] text-[#a9b9a9]">Studio owner</p>
          </div>
        </div>

      </aside>

      {/* MAIN CONTENT */}
      <div className="flex-1 min-w-0">

        {/* TOPBAR */}
        <header className="h-[66px] bg-[#fffefa] border-b border-[#deded3] flex items-center justify-between px-5 lg:px-8">
          <p className="text-xs text-[#85877b]">
            Workspace&nbsp; / &nbsp;Orders & bookings
          </p>

          <div className="flex items-center gap-5">
            <div className="hidden sm:block bg-[#f5f4ee] px-4 py-3 rounded w-52 text-xs text-[#85877b]">
              ⌕ &nbsp; Search orders, products...
            </div>

            <span>♧</span>

            <div className="w-8 h-8 rounded-full bg-[#e8ecdf] flex items-center justify-center text-[10px]">
              NS
            </div>
          </div>
        </header>

        <main className="p-5 lg:p-7">

          {/* PAGE TITLE */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-7">
            <div>
              <h1 className="text-3xl lg:text-4xl font-primary">
                Orders & bookings
              </h1>
              <p className="text-xs text-[#85877b] mt-2">
                Every little piece of nature, from reservation to doorstep.
              </p>
            </div>

            <button
              type="button"
              className="bg-[#284d3b] text-white px-4 py-3 rounded text-xs hover:bg-[#1d3d2d] transition"
            >
              Create order&nbsp; +
            </button>
          </div>

          {/* STATISTICS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
            {stats.map((stat) => (
              <StatCard key={stat.title} {...stat} />
            ))}
          </div>

          {/* ALERT */}
          <div className="bg-[#f5ecd8] text-[#66583c] rounded p-4 flex flex-wrap items-center justify-between gap-3 mb-5">
            <p className="text-xs">
              ◷ &nbsp; 2 product reservations expire today. Send a reminder before their 24-hour hold ends.
            </p>

            <button className="text-xs text-[#a87931]">
              Review reservations&nbsp; →
            </button>
          </div>

          {/* ORDERS TABLE */}
          <section className="bg-[#fffefa] border border-[#deded3] rounded-md">

            {/* TABS */}
            <div className="px-5 pt-5">
              <div className="flex gap-6 overflow-x-auto border-b border-[#deded3]">
                {tabs.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`text-xs pb-4 whitespace-nowrap ${
                      activeTab === tab
                        ? "text-[#294638] font-semibold border-b-2 border-[#426653]"
                        : "text-[#85877b]"
                    }`}
                  >
                    {tab}
                    {tab === "All orders" && " 186"}
                    {tab === "Awaiting payment" && " 4"}
                    {tab === "Processing" && " 12"}
                  </button>
                ))}
              </div>
            </div>

            {/* TABLE FILTERS */}
            <div className="p-5 flex flex-col md:flex-row gap-3 justify-between">

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="⌕  Search order number, customer or product"
                className="bg-[#f5f4ee] rounded px-4 py-3 text-xs w-full md:max-w-xs outline-none focus:ring-1 focus:ring-[#426653]"
              />

              <div className="flex flex-wrap gap-2">

                <button className="border border-[#deded3] rounded px-3 py-2 text-xs">
                  Oct 1 – 18, 2026 &nbsp; ▦
                </button>

                <select
                  value={deliveryFilter}
                  onChange={(e) => setDeliveryFilter(e.target.value)}
                  className="border border-[#deded3] rounded px-3 py-2 text-xs bg-white outline-none"
                >
                  <option>All delivery</option>
                  <option>Standard delivery</option>
                  <option>Studio pickup</option>
                </select>

                <button
                  onClick={exportOrders}
                  className="border border-[#deded3] rounded px-3 py-2 text-xs hover:bg-[#f5f4ee]"
                >
                  Export&nbsp; ↓
                </button>

              </div>
            </div>

            {/* TABLE */}
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[850px]">

                <thead className="bg-[#f0f1e9] text-[10px] text-[#85877b]">
                  <tr>
                    <th className="px-5 py-3 font-medium">Order</th>
                    <th className="px-5 py-3 font-medium">Customer</th>
                    <th className="px-5 py-3 font-medium">Product</th>
                    <th className="px-5 py-3 font-medium">Dispatch</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium">Total</th>
                    <th className="px-5 py-3"></th>
                  </tr>
                </thead>

                <tbody>
                  {filteredOrders.map((order) => (
                    <tr
                      key={order.id}
                      className="border-b border-[#deded3] hover:bg-[#fafaf5] transition"
                    >
                      <td className="px-5 py-4 text-xs font-medium">
                        #{order.id}
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-7 h-7 rounded-full bg-[#e8ecdf] text-[#426653] flex items-center justify-center text-[10px]">
                            {order.initials}
                          </div>

                          <span className="text-xs whitespace-nowrap">
                            {order.customer}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-xs">
                        {order.product}
                      </td>

                      <td className="px-5 py-4 text-xs whitespace-nowrap">
                        {order.dispatch}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={order.status} />
                      </td>

                      <td className="px-5 py-4 text-xs whitespace-nowrap">
                        ${order.total.toFixed(2)}
                      </td>

                      <td className="px-5 py-4 text-lg">
                        <button type="button" aria-label={`More actions for ${order.id}`}>
                          ···
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredOrders.length === 0 && (
                    <tr>
                      <td colSpan="7" className="text-center py-10 text-sm text-[#85877b]">
                        No orders found.
                      </td>
                    </tr>
                  )}
                </tbody>

              </table>
            </div>

            {/* TABLE FOOTER */}
            <div className="px-5 py-4 flex justify-between items-center text-[10px] text-[#85877b]">
              <span>
                Showing {filteredOrders.length} of 186 orders · Amounts in USD
              </span>

              <div className="flex gap-4 text-[#294638]">
                <button type="button">‹</button>
                <button type="button">1</button>
                <button type="button">2</button>
                <button type="button">3</button>
                <button type="button">›</button>
              </div>
            </div>

          </section>

          {/* BOTTOM INFORMATION */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 mt-5">

            {/* UPCOMING DISPATCHES */}
            <section className="bg-[#fffefa] border border-[#deded3] rounded-md p-5">

              <div className="flex justify-between items-center mb-5">
                <h2 className="font-semibold text-sm">
                  Upcoming dispatches
                </h2>

                <button className="text-xs text-[#85877b]">
                  View schedule ↗
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3">

                {[
                  ["MON · TODAY", "19", "2 orders", "1 payment pending"],
                  ["TUE · TOMORROW", "20", "3 orders", "Ready to prepare"],
                  ["WEDNESDAY", "21", "4 orders", "1 reserved piece"],
                ].map(([day, date, orders, note]) => (
                  <div key={day} className="bg-[#f5f4ee] p-3">
                    <p className="text-[9px] text-[#85877b]">
                      {day}
                    </p>

                    <p className="text-3xl font-primary mt-4">
                      {date}
                    </p>

                    <p className="text-xs mt-2">{orders}</p>

                    <p className="text-[9px] text-[#85877b] mt-2">
                      {note}
                    </p>
                  </div>
                ))}

              </div>

            </section>

            {/* RESERVATION WORKFLOW */}
            <section className="bg-[#fffefa] border border-[#deded3] rounded-md p-5">

              <div className="flex justify-between items-center">
                <h2 className="font-semibold text-sm">
                  Reservation to delivery
                </h2>

                <span className="text-[10px] text-[#85877b]">
                  Studio workflow
                </span>
              </div>

              <p className="text-xs text-[#85877b] mt-5 mb-5 leading-5">
                Bookings reserve products, not workshops. A piece is held for
                24 hours before payment.
              </p>

              <div className="space-y-3 text-xs">
                <p>01 &nbsp; Confirm payment & prepare the piece</p>
                <p>02 &nbsp; Wrap with care · plastic-free, ready for gifting</p>
                <p>03 &nbsp; Dispatch in 2–3 business days & share tracking</p>
              </div>

            </section>

          </div>

          {/* FOOTER */}
          <footer className="flex flex-col sm:flex-row justify-between gap-2 text-[10px] text-[#85877b] mt-7 pb-3">
            <p>© 2026 Ecoprint Studio</p>
            <p>Last synced just now · All systems healthy</p>
          </footer>

        </main>
      </div>
    </div>
  );
}