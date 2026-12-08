
import { useMemo, useState } from "react";
import {
  FiUsers,
  FiUserPlus,
  FiRepeat,
  FiMail,
  FiSearch,
  FiDownload,
  FiMapPin,
} from "react-icons/fi";

import AdminLayout from "../../components/admin/AdminLayout";

// SAMPLE CUSTOMER DATA
const customersData = [
  {
    id: 1,
    name: "Sarah Anderson",
    email: "sarah.anderson@email.com",
    location: "Jakarta",
    orders: 8,
    totalSpent: 420,
    lastOrder: "2026-12-01",
    subscribed: true,
    type: "returning",
  },
  {
    id: 2,
    name: "Emily Parker",
    email: "emily.parker@email.com",
    location: "Tangerang",
    orders: 1,
    totalSpent: 85,
    lastOrder: "2026-12-02",
    subscribed: true,
    type: "new",
  },
  {
    id: 3,
    name: "Olivia Martin",
    email: "olivia.martin@email.com",
    location: "Surabaya",
    orders: 5,
    totalSpent: 275,
    lastOrder: "2026-11-28",
    subscribed: true,
    type: "returning",
  },
  {
    id: 4,
    name: "Sophia Williams",
    email: "sophia.w@email.com",
    location: "Jakarta",
    orders: 1,
    totalSpent: 42,
    lastOrder: "2026-12-03",
    subscribed: false,
    type: "new",
  },
  {
    id: 5,
    name: "Isabella Brown",
    email: "isabella.b@email.com",
    location: "Yogyakarta",
    orders: 4,
    totalSpent: 310,
    lastOrder: "2026-11-25",
    subscribed: true,
    type: "returning",
  },
  {
    id: 6,
    name: "Charlotte Davis",
    email: "charlotte.d@email.com",
    location: "Tangerang",
    orders: 2,
    totalSpent: 126,
    lastOrder: "2026-11-30",
    subscribed: false,
    type: "returning",
  },
  {
    id: 7,
    name: "Amelia Wilson",
    email: "amelia.w@email.com",
    location: "Jakarta",
    orders: 1,
    totalSpent: 51,
    lastOrder: "2026-12-01",
    subscribed: true,
    type: "new",
  },
];

export default function AdminCustomers() {
  const [customers] = useState(customersData);

  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [subscriptionFilter, setSubscriptionFilter] = useState("all");

  // STATISTICS
  const totalCustomers = customers.length;

  const newCustomers = customers.filter(
    (customer) => customer.type === "new"
  ).length;

  const returningCustomers = customers.filter(
    (customer) => customer.type === "returning"
  ).length;

  const returningPercentage =
    totalCustomers > 0
      ? Math.round((returningCustomers / totalCustomers) * 100)
      : 0;

  const subscribers = customers.filter(
    (customer) => customer.subscribed
  ).length;

  // FILTER CUSTOMERS
  const filteredCustomers = useMemo(() => {
    return customers.filter((customer) => {
      const searchValue = search.toLowerCase();

      const matchSearch =
        customer.name.toLowerCase().includes(searchValue) ||
        customer.email.toLowerCase().includes(searchValue) ||
        customer.location.toLowerCase().includes(searchValue);

      const matchTab =
        activeTab === "all" || customer.type === activeTab;

      const matchLocation =
        locationFilter === "all" ||
        customer.location === locationFilter;

      const matchSubscription =
        subscriptionFilter === "all" ||
        (subscriptionFilter === "subscribed" && customer.subscribed) ||
        (subscriptionFilter === "unsubscribed" && !customer.subscribed);

      return (
        matchSearch &&
        matchTab &&
        matchLocation &&
        matchSubscription
      );
    });
  }, [
    customers,
    search,
    activeTab,
    locationFilter,
    subscriptionFilter,
  ]);

  // TOP LOCATIONS
  const locationSummary = useMemo(() => {
    const summary = {};

    customers.forEach((customer) => {
      summary[customer.location] =
        (summary[customer.location] || 0) + 1;
    });

    return Object.entries(summary)
      .map(([location, count]) => ({ location, count }))
      .sort((a, b) => b.count - a.count);
  }, [customers]);

  // EXPORT CSV
  const exportCustomers = () => {
    const headers = [
      "Name",
      "Email",
      "Location",
      "Orders",
      "Total Spent",
      "Last Order",
      "Email Subscription",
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
    link.download = "arkaz-customers.csv";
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
              Customers
            </h1>

            <p className="text-sm text-[#858779] mt-2">
              Get to know the people behind every thoughtful purchase.
            </p>
          </div>

          <button
            type="button"
            onClick={exportCustomers}
            className="flex items-center justify-center gap-2 bg-[#284d3b] text-white px-5 py-3 rounded text-sm hover:bg-[#365b47] transition"
          >
            <FiDownload size={16} />
            Export customers
          </button>
        </div>

        {/* STATISTICS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

          {[
            {
              label: "Total customers",
              value: totalCustomers,
              note: "All registered customers",
              icon: FiUsers,
            },
            {
              label: "New customers",
              value: newCustomers,
              note: "New customer records",
              icon: FiUserPlus,
            },
            {
              label: "Returning customers",
              value: `${returningPercentage}%`,
              note: `${returningCustomers} returning customers`,
              icon: FiRepeat,
            },
            {
              label: "Email subscribers",
              value: subscribers,
              note: "Customers subscribed to email",
              icon: FiMail,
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

        {/* CUSTOMER TABLE */}
        <div className="bg-[#fffefa] border border-[#deded3] rounded overflow-hidden">

          {/* TABS */}
          <div className="px-5 pt-5">
            <div className="flex gap-6 border-b border-[#deded3] text-sm overflow-x-auto">

              {[
                { label: "All customers", value: "all", count: totalCustomers },
                { label: "New", value: "new", count: newCustomers },
                { label: "Returning", value: "returning", count: returningCustomers },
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
                placeholder="Search name, email, location..."
                className="bg-transparent text-sm outline-none w-full"
              />
            </div>

            <div className="flex flex-wrap gap-2">

              <select
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                className="border border-[#deded3] rounded px-3 py-2 text-sm bg-white outline-none"
              >
                <option value="all">All locations</option>
                {locationSummary.map((item) => (
                  <option key={item.location} value={item.location}>
                    {item.location}
                  </option>
                ))}
              </select>

              <select
                value={subscriptionFilter}
                onChange={(e) => setSubscriptionFilter(e.target.value)}
                className="border border-[#deded3] rounded px-3 py-2 text-sm bg-white outline-none"
              >
                <option value="all">All email status</option>
                <option value="subscribed">Subscribed</option>
                <option value="unsubscribed">Not subscribed</option>
              </select>

            </div>
          </div>

          {/* TABLE */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left whitespace-nowrap">

              <thead className="bg-[#f0f1e9] text-[#858779] text-xs">
                <tr>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Location</th>
                  <th className="px-5 py-4">Orders</th>
                  <th className="px-5 py-4">Total spent</th>
                  <th className="px-5 py-4">Last order</th>
                  <th className="px-5 py-4">Email status</th>
                </tr>
              </thead>

              <tbody>
                {filteredCustomers.map((customer) => (
                  <tr
                    key={customer.id}
                    className="border-b border-[#deded3] hover:bg-[#faf9f4] transition"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#e8eddf] flex items-center justify-center text-[#426653] font-semibold">
                          {customer.name.charAt(0)}
                        </div>

                        <div>
                          <p className="font-medium text-[#284333]">
                            {customer.name}
                          </p>
                          <p className="text-xs text-[#858779] mt-1">
                            {customer.email}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-[#526354]">
                      <span className="flex items-center gap-2">
                        <FiMapPin size={14} />
                        {customer.location}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-[#526354]">
                      {customer.orders}
                    </td>

                    <td className="px-5 py-4 text-[#284333] font-medium">
                      {formatCurrency(customer.totalSpent)}
                    </td>

                    <td className="px-5 py-4 text-[#526354]">
                      {formatDate(customer.lastOrder)}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`px-2 py-1 rounded text-xs ${
                          customer.subscribed
                            ? "bg-[#e8eddf] text-[#426653]"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {customer.subscribed ? "Subscribed" : "Not subscribed"}
                      </span>
                    </td>
                  </tr>
                ))}

                {filteredCustomers.length === 0 && (
                  <tr>
                    <td
                      colSpan="6"
                      className="text-center py-12 text-[#858779]"
                    >
                      No customers found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="px-5 py-4 text-xs text-[#858779]">
            Showing {filteredCustomers.length} of {totalCustomers} customers
          </div>
        </div>

        {/* CUSTOMER INSIGHTS */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">

          {/* CUSTOMER SPOTLIGHT */}
          <div className="bg-[#fffefa] border border-[#deded3] rounded p-5">
            <h2 className="font-semibold text-[#284333] mb-5">
              Customer spotlight
            </h2>

            {customers
              .filter((customer) => customer.orders > 1)
              .sort((a, b) => b.totalSpent - a.totalSpent)
              .slice(0, 3)
              .map((customer) => (
                <div
                  key={customer.id}
                  className="flex items-center justify-between gap-3 mb-5 last:mb-0"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-[#e8eddf] flex items-center justify-center text-[#426653] font-semibold">
                      {customer.name.charAt(0)}
                    </div>

                    <div>
                      <p className="text-sm font-medium text-[#284333]">
                        {customer.name}
                      </p>
                      <p className="text-xs text-[#858779]">
                        {customer.orders} orders
                      </p>
                    </div>
                  </div>

                  <p className="text-sm font-medium text-[#284333]">
                    {formatCurrency(customer.totalSpent)}
                  </p>
                </div>
              ))}
          </div>

          {/* TOP LOCATIONS */}
          <div className="bg-[#fffefa] border border-[#deded3] rounded p-5">
            <h2 className="font-semibold text-[#284333] mb-5">
              Top customer locations
            </h2>

            {locationSummary.map((item) => (
              <div key={item.location} className="mb-5 last:mb-0">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-[#526354]">
                    {item.location}
                  </span>

                  <span className="text-[#284333] font-medium">
                    {item.count} customers
                  </span>
                </div>

                <div className="w-full h-2 bg-[#edf0e7] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#426653] rounded-full"
                    style={{
                      width: `${
                        totalCustomers > 0
                          ? (item.count / totalCustomers) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

        </div>

      </div>
    </AdminLayout>
  );
}