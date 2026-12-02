import { useMemo, useState } from "react";

// DATA CUSTOMER SEMENTARA
const customers = [
  {
    id: 1,
    name: "Maya Rahman",
    email: "maya.rahman@email.com",
    location: "Portland, US",
    country: "United States",
    orders: 1,
    totalSpent: 74,
    lastOrder: "Oct 18, 2026",
    subscribed: true,
    isNew: true,
    isReturning: false,
  },
  {
    id: 2,
    name: "Anna Liu",
    email: "anna.liu@email.com",
    location: "Seattle, US",
    country: "United States",
    orders: 4,
    totalSpent: 248,
    lastOrder: "Oct 18, 2026",
    subscribed: true,
    isNew: false,
    isReturning: true,
  },
  {
    id: 3,
    name: "James Sullivan",
    email: "james.s@email.com",
    location: "Melbourne, AU",
    country: "Australia",
    orders: 2,
    totalSpent: 134,
    lastOrder: "Oct 17, 2026",
    subscribed: false,
    isNew: false,
    isReturning: true,
  },
  {
    id: 4,
    name: "Sofia Wilson",
    email: "sofia.w@email.com",
    location: "London, UK",
    country: "United Kingdom",
    orders: 3,
    totalSpent: 166,
    lastOrder: "Oct 16, 2026",
    subscribed: true,
    isNew: false,
    isReturning: true,
  },
  {
    id: 5,
    name: "Daniel Park",
    email: "daniel.park@email.com",
    location: "Toronto, CA",
    country: "Canada",
    orders: 2,
    totalSpent: 122,
    lastOrder: "Oct 12, 2026",
    subscribed: true,
    isNew: false,
    isReturning: true,
  },
  {
    id: 6,
    name: "Lila Putri",
    email: "lila.putri@email.com",
    location: "Bandung, ID",
    country: "Indonesia",
    orders: 5,
    totalSpent: 284,
    lastOrder: "Oct 18, 2026",
    subscribed: true,
    isNew: false,
    isReturning: true,
  },
  {
    id: 7,
    name: "Emma Taylor",
    email: "emma.t@email.com",
    location: "Bristol, UK",
    country: "United Kingdom",
    orders: 1,
    totalSpent: 62,
    lastOrder: "Oct 17, 2026",
    subscribed: false,
    isNew: true,
    isReturning: false,
  },
];

// STAT CARD
function StatCard({ title, value, description }) {
  return (
    <div className="bg-[#fffefa] border border-[#deded3] rounded-md p-4">
      <p className="text-xs text-[#85877b]">{title}</p>

      <h2 className="text-3xl font-medium text-[#294638] mt-2">
        {value}
      </h2>

      <p className="text-[10px] text-[#476650] mt-3">
        {description}
      </p>
    </div>
  );
}

// EMAIL STATUS BADGE
function EmailStatus({ subscribed }) {
  return (
    <span
      className={`inline-block rounded px-2.5 py-1 text-[10px] whitespace-nowrap ${
        subscribed
          ? "bg-[#e5ecdf] text-[#496a4e]"
          : "bg-[#e9ebe4] text-[#777b70]"
      }`}
    >
      {subscribed ? "Subscribed" : "Not subscribed"}
    </span>
  );
}

// CUSTOMER AVATAR
function Avatar({ name, size = "normal" }) {
  const initials = name
    .split(" ")
    .map((word) => word[0])
    .slice(0, 2)
    .join("");

  return (
    <div
      className={`rounded-full bg-[#e8ecdf] text-[#426653] flex items-center justify-center shrink-0 ${
        size === "large" ? "w-10 h-10 text-xs" : "w-7 h-7 text-[9px]"
      }`}
    >
      {initials}
    </div>
  );
}

export default function AdminCustomers() {
  const [activeTab, setActiveTab] = useState("All customers");
  const [search, setSearch] = useState("");
  const [locationFilter, setLocationFilter] = useState("All locations");
  const [subscriptionFilter, setSubscriptionFilter] = useState("All");

  // STATISTICS
  const stats = [
    {
      title: "Total customers",
      value: "142",
      description: "↗ 8.2% vs. previous period",
    },
    {
      title: "New this month",
      value: "38",
      description: "A little more room at the table",
    },
    {
      title: "Returning customers",
      value: "32%",
      description: "↗ 4.1 pts vs. previous period",
    },
    {
      title: "Email subscribers",
      value: "108",
      description: "76% of your community",
    },
  ];

  // TAB COUNTS
  const tabCounts = {
    "All customers": 142,
    "New this month": 38,
    "Returning customers": 45,
    "Email subscribers": 108,
  };

  const tabs = [
    "All customers",
    "New this month",
    "Returning customers",
    "Email subscribers",
  ];

  // FILTER CUSTOMER
  const filteredCustomers = useMemo(() => {
    return customers.filter((customer) => {
      const matchesSearch =
        customer.name.toLowerCase().includes(search.toLowerCase()) ||
        customer.email.toLowerCase().includes(search.toLowerCase()) ||
        customer.location.toLowerCase().includes(search.toLowerCase());

      const matchesTab =
        activeTab === "All customers" ||
        (activeTab === "New this month" && customer.isNew) ||
        (activeTab === "Returning customers" && customer.isReturning) ||
        (activeTab === "Email subscribers" && customer.subscribed);

      const matchesLocation =
        locationFilter === "All locations" ||
        customer.country === locationFilter;

      const matchesSubscription =
        subscriptionFilter === "All" ||
        (subscriptionFilter === "Subscribed" && customer.subscribed) ||
        (subscriptionFilter === "Not subscribed" && !customer.subscribed);

      return (
        matchesSearch &&
        matchesTab &&
        matchesLocation &&
        matchesSubscription
      );
    });
  }, [search, activeTab, locationFilter, subscriptionFilter]);

  // EXPORT CSV
  const exportCustomers = () => {
    const headers = [
      "Name",
      "Email",
      "Location",
      "Orders",
      "Total Spent",
      "Last Order",
      "Email Status",
    ];

    const rows = filteredCustomers.map((customer) => [
      customer.name,
      customer.email,
      customer.location,
      customer.orders,
      customer.totalSpent,
      customer.lastOrder,
      customer.subscribed ? "Subscribed" : "Not subscribed",
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "arkaz-customers.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  // CUSTOMER SPOTLIGHT
  const spotlight = customers.find(
    (customer) => customer.name === "Lila Putri"
  );

  // LOCATION STATISTICS
  const locationStats = [
    { name: "United States", count: 58 },
    { name: "Indonesia", count: 34 },
    { name: "United Kingdom", count: 22 },
    { name: "Other locations", count: 28 },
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
                label === "Customers"
                  ? "bg-[#426653] text-white"
                  : "hover:bg-[#365b47]"
              }`}
            >
              <span>{icon}</span>
              <span>{label}</span>

              {label === "Orders & bookings" && (
                <span className="ml-auto text-xs">12</span>
              )}

              {label === "Products" && (
                <span className="ml-auto text-xs">6</span>
              )}
            </a>
          ))}
        </nav>

        <div className="border-t border-[#496957] mt-7 pt-5 space-y-2 text-sm">
          <a href="#" className="block px-3 py-3">
            ⚙ Settings
          </a>
          <a href="#" className="block px-3 py-3">
            ⓘ Help & support
          </a>
          <a href="/" className="block px-3 py-3">
            ↗ Visit storefront
          </a>
        </div>

        <div className="bg-[#365b47] p-4 rounded mt-8">
          <p className="text-2xl mb-2">♧</p>

          <h3 className="font-primary text-xl text-white">
            Room to grow.
          </h3>

          <p className="text-xs text-[#bdcdbf] mt-2 leading-5">
            Your next botanical collection starts with a single leaf.
          </p>

          <a href="/admin/products" className="text-xs text-white block mt-4">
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
        <header className="h-[66px] bg-[#fffefa] border-b border-[#deded3] flex items-center justify-between px-5 lg:px-7">

          <p className="text-xs text-[#85877b]">
            Workspace&nbsp; / &nbsp;Customers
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
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">

            <div>
              <h1 className="text-3xl lg:text-4xl font-primary">
                Customers
              </h1>

              <p className="text-xs text-[#85877b] mt-2">
                Small batches. Meaningful connections. Meet your growing community.
              </p>
            </div>

            <button
              type="button"
              className="bg-[#284d3b] text-white px-4 py-3 rounded text-xs hover:bg-[#1d3d2d] transition"
            >
              Add customer&nbsp; +
            </button>

          </div>

          {/* STATISTICS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">

            {stats.map((stat) => (
              <StatCard
                key={stat.title}
                title={stat.title}
                value={stat.value}
                description={stat.description}
              />
            ))}

          </div>

          {/* CUSTOMER TABLE */}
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
                    {tab} &nbsp; {tabCounts[tab]}
                  </button>
                ))}

              </div>

            </div>

            {/* FILTERS */}
            <div className="p-5 flex flex-col xl:flex-row gap-3 justify-between">

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="⌕  Search name, email or location"
                className="bg-[#f5f4ee] rounded px-4 py-3 text-xs w-full xl:max-w-xs outline-none focus:ring-1 focus:ring-[#426653]"
              />

              <div className="flex flex-wrap gap-2">

                <select
                  value={locationFilter}
                  onChange={(e) => setLocationFilter(e.target.value)}
                  className="border border-[#deded3] rounded px-3 py-2 text-xs bg-white outline-none"
                >
                  <option>All locations</option>
                  <option>United States</option>
                  <option>Indonesia</option>
                  <option>United Kingdom</option>
                  <option>Australia</option>
                  <option>Canada</option>
                </select>

                <select
                  value={subscriptionFilter}
                  onChange={(e) => setSubscriptionFilter(e.target.value)}
                  className="border border-[#deded3] rounded px-3 py-2 text-xs bg-white outline-none"
                >
                  <option value="All">More filters</option>
                  <option value="Subscribed">Subscribed</option>
                  <option value="Not subscribed">Not subscribed</option>
                </select>

                <button
                  type="button"
                  onClick={exportCustomers}
                  className="border border-[#deded3] rounded px-3 py-2 text-xs hover:bg-[#f5f4ee]"
                >
                  Export&nbsp; ↓
                </button>

              </div>

            </div>

            {/* TABLE */}
            <div className="overflow-x-auto">

              <table className="w-full text-left min-w-[900px]">

                <thead className="bg-[#f0f1e9] text-[10px] text-[#85877b]">
                  <tr>
                    <th className="px-5 py-3 font-medium">Customer</th>
                    <th className="px-5 py-3 font-medium">Location</th>
                    <th className="px-5 py-3 font-medium">Orders</th>
                    <th className="px-5 py-3 font-medium">Total spent</th>
                    <th className="px-5 py-3 font-medium">Last order</th>
                    <th className="px-5 py-3 font-medium">Email status</th>
                    <th className="px-5 py-3"></th>
                  </tr>
                </thead>

                <tbody>

                  {filteredCustomers.map((customer) => (
                    <tr
                      key={customer.id}
                      className="border-b border-[#deded3] hover:bg-[#fafaf5] transition"
                    >

                      {/* CUSTOMER */}
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">

                          <Avatar name={customer.name} />

                          <div>
                            <p className="text-xs font-medium">
                              {customer.name}
                            </p>

                            <p className="text-[10px] text-[#85877b] mt-1">
                              {customer.email}
                            </p>
                          </div>

                        </div>
                      </td>

                      {/* LOCATION */}
                      <td className="px-5 py-3 text-xs whitespace-nowrap">
                        {customer.location}
                      </td>

                      {/* ORDERS */}
                      <td className="px-5 py-3 text-xs">
                        {customer.orders}
                      </td>

                      {/* TOTAL SPENT */}
                      <td className="px-5 py-3 text-xs whitespace-nowrap">
                        ${customer.totalSpent.toFixed(2)}
                      </td>

                      {/* LAST ORDER */}
                      <td className="px-5 py-3 text-xs whitespace-nowrap">
                        {customer.lastOrder}
                      </td>

                      {/* EMAIL STATUS */}
                      <td className="px-5 py-3">
                        <EmailStatus subscribed={customer.subscribed} />
                      </td>

                      {/* ACTION */}
                      <td className="px-5 py-3 text-lg">
                        <button
                          type="button"
                          aria-label={`More actions for ${customer.name}`}
                        >
                          ···
                        </button>
                      </td>

                    </tr>
                  ))}

                  {filteredCustomers.length === 0 && (
                    <tr>
                      <td
                        colSpan="7"
                        className="text-center py-10 text-sm text-[#85877b]"
                      >
                        No customers found.
                      </td>
                    </tr>
                  )}

                </tbody>

              </table>

            </div>

            {/* TABLE FOOTER */}
            <div className="px-5 py-4 flex flex-col sm:flex-row justify-between gap-3 text-[10px] text-[#85877b]">
              <p>
                Showing {filteredCustomers.length} of {customers.length} sample customers · Total spent includes delivery
              </p>

              <div className="flex gap-4">
                <button type="button">‹</button>
                <button type="button" className="text-[#294638]">1</button>
                <button type="button">2</button>
                <button type="button">3</button>
                <button type="button">...</button>
                <button type="button">›</button>
              </div>
            </div>

          </section>

          {/* BOTTOM CARDS */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 mt-5">

            {/* CUSTOMER SPOTLIGHT */}
            <section className="bg-[#fffefa] border border-[#deded3] rounded-md p-5">

              <div className="flex justify-between items-center mb-5">
                <h2 className="font-semibold text-sm">
                  Customer spotlight
                </h2>

                <button
                  type="button"
                  className="text-[10px] text-[#85877b]"
                >
                  View profile ↗
                </button>
              </div>

              {spotlight && (
                <>
                  <div className="flex items-center gap-3">

                    <Avatar name={spotlight.name} size="large" />

                    <div className="flex-1">
                      <p className="text-sm font-medium">
                        {spotlight.name}
                      </p>

                      <p className="text-[10px] text-[#85877b] mt-1">
                        Bandung, Indonesia · Customer since June 2026
                      </p>
                    </div>

                    <span className="bg-[#e5ecdf] text-[#496a4e] rounded px-2 py-1 text-[10px]">
                      Returning
                    </span>

                  </div>

                  <div className="grid grid-cols-3 gap-3 my-7">

                    <div>
                      <h3 className="font-primary text-3xl">
                        {spotlight.orders}
                      </h3>

                      <p className="text-[10px] text-[#85877b] mt-1">
                        Orders placed
                      </p>
                    </div>

                    <div>
                      <h3 className="font-primary text-3xl">
                        ${spotlight.totalSpent}
                      </h3>

                      <p className="text-[10px] text-[#85877b] mt-1">
                        Total spent
                      </p>
                    </div>

                    <div>
                      <h3 className="font-primary text-xl">
                        Home & living
                      </h3>

                      <p className="text-[10px] text-[#85877b] mt-2">
                        Favourite collection
                      </p>
                    </div>

                  </div>

                  <div className="border-t border-[#deded3] pt-5">
                    <p className="text-[10px] text-[#85877b] leading-5">
                      Latest order: Woodland Linen Cushion · $48.00 · Studio pickup on Oct 20.
                    </p>
                  </div>
                </>
              )}

            </section>

            {/* TOP LOCATIONS */}
            <section className="bg-[#fffefa] border border-[#deded3] rounded-md p-5">

              <div className="flex justify-between items-center mb-6">
                <h2 className="font-semibold text-sm">
                  Where your pieces find a home
                </h2>

                <span className="text-[10px] text-[#85877b]">
                  Top locations
                </span>
              </div>

              <div className="space-y-5">

                {locationStats.map((location) => (
                  <div key={location.name}>

                    <div className="flex justify-between items-center text-[10px] mb-2">
                      <span>{location.name}</span>

                      <span className="text-[#85877b]">
                        {location.count} customers
                      </span>
                    </div>

                    <div className="w-full h-1 bg-[#eff0e9] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#284d3b] rounded-full"
                        style={{
                          width: `${(location.count / 58) * 100}%`,
                        }}
                      />
                    </div>

                  </div>
                ))}

              </div>

            </section>

          </div>

          {/* EMAIL PRIVACY NOTE */}
          <div className="bg-[#e8ecdf] text-[#426653] p-4 mt-5">

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">

              <div>
                <p className="text-xs font-medium">
                  Thoughtful connections, with permission.
                </p>

                <p className="text-[10px] text-[#85877b] mt-2">
                  Only send studio letters to subscribed customers. Keep customer details private and up to date.
                </p>
              </div>

              <button
                type="button"
                className="text-[10px] whitespace-nowrap"
              >
                Manage preferences&nbsp; ↗
              </button>

            </div>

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