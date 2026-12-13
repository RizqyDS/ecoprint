
import { useMemo, useState } from "react";
import {
  FiTag,
  FiPlus,
  FiPercent,
  FiDollarSign,
  FiTruck,
  FiSearch,
  FiEdit2,
  FiTrash2,
  FiCalendar,
  FiGift,
  FiTrendingUp,
} from "react-icons/fi";

import AdminLayout from "../../components/admin/AdminLayout";

// SAMPLE DISCOUNT DATA
const discountsData = [
  {
    id: 1,
    code: "WELCOME10",
    type: "percentage",
    value: 10,
    minPurchase: 0,
    usageLimit: 100,
    used: 24,
    startDate: "2026-12-01",
    endDate: "2026-12-31",
    status: "active",
  },
  {
    id: 2,
    code: "BOTANICAL15",
    type: "percentage",
    value: 15,
    minPurchase: 300,
    usageLimit: 50,
    used: 18,
    startDate: "2026-12-01",
    endDate: "2026-12-25",
    status: "active",
  },
  {
    id: 3,
    code: "FREESHIP",
    type: "free_shipping",
    value: 0,
    minPurchase: 200,
    usageLimit: 100,
    used: 45,
    startDate: "2026-12-10",
    endDate: "2026-12-31",
    status: "active",
  },
  {
    id: 4,
    code: "NEWYEAR20",
    type: "percentage",
    value: 20,
    minPurchase: 500,
    usageLimit: 100,
    used: 0,
    startDate: "2026-12-20",
    endDate: "2027-01-05",
    status: "scheduled",
  },
  {
    id: 5,
    code: "GIFT50",
    type: "fixed",
    value: 50,
    minPurchase: 250,
    usageLimit: 75,
    used: 0,
    startDate: "2026-12-22",
    endDate: "2027-01-10",
    status: "scheduled",
  },
  {
    id: 6,
    code: "SUMMER10",
    type: "percentage",
    value: 10,
    minPurchase: 100,
    usageLimit: 100,
    used: 67,
    startDate: "2026-10-01",
    endDate: "2026-10-31",
    status: "expired",
  },
  {
    id: 7,
    code: "ARKAZ25",
    type: "percentage",
    value: 25,
    minPurchase: 500,
    usageLimit: 50,
    used: 50,
    startDate: "2026-09-01",
    endDate: "2026-09-30",
    status: "expired",
  },
];

const emptyForm = {
  code: "",
  type: "percentage",
  value: "",
  minPurchase: 0,
  usageLimit: 100,
  startDate: "",
  endDate: "",
  status: "active",
};

export default function Discounts() {
  const [discounts, setDiscounts] = useState(discountsData);

  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDiscount, setEditingDiscount] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  // STATISTICS
  const totalDiscounts = discounts.length;

  const activeDiscounts = discounts.filter(
    (discount) => discount.status === "active"
  ).length;

  const scheduledDiscounts = discounts.filter(
    (discount) => discount.status === "scheduled"
  ).length;

  const totalRedemptions = discounts.reduce(
    (total, discount) => total + discount.used,
    0
  );

  // FILTER DISCOUNTS
  const filteredDiscounts = useMemo(() => {
    return discounts.filter((discount) => {
      const searchValue = search.toLowerCase();

      const matchSearch = discount.code
        .toLowerCase()
        .includes(searchValue);

      const matchTab =
        activeTab === "all" || discount.status === activeTab;

      const matchType =
        typeFilter === "all" || discount.type === typeFilter;

      return matchSearch && matchTab && matchType;
    });
  }, [discounts, search, activeTab, typeFilter]);

  // FORMAT DATE
  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // FORMAT CURRENCY
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // DISCOUNT LABEL
  const getDiscountLabel = (discount) => {
    if (discount.type === "percentage") {
      return `${discount.value}% OFF`;
    }

    if (discount.type === "fixed") {
      return `${formatCurrency(discount.value)} OFF`;
    }

    return "Free Shipping";
  };

  // OPEN CREATE MODAL
  const handleCreate = () => {
    setEditingDiscount(null);
    setFormData(emptyForm);
    setIsModalOpen(true);
  };

  // OPEN EDIT MODAL
  const handleEdit = (discount) => {
    setEditingDiscount(discount);

    setFormData({
      ...discount,
      value:
        discount.type === "free_shipping" ? "" : discount.value,
    });

    setIsModalOpen(true);
  };

  // CLOSE MODAL
  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingDiscount(null);
    setFormData(emptyForm);
  };

  // FORM INPUT
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // SAVE DISCOUNT
  const handleSubmit = (e) => {
    e.preventDefault();

    const normalizedCode = formData.code.trim().toUpperCase();

    if (!normalizedCode) {
      alert("Please enter a discount code.");
      return;
    }

    const duplicateCode = discounts.some(
      (discount) =>
        discount.code.toLowerCase() === normalizedCode.toLowerCase() &&
        discount.id !== editingDiscount?.id
    );

    if (duplicateCode) {
      alert("This discount code already exists.");
      return;
    }

    if (
      formData.type !== "free_shipping" &&
      Number(formData.value) <= 0
    ) {
      alert("Please enter a valid discount value.");
      return;
    }

    if (
      formData.type === "percentage" &&
      Number(formData.value) > 100
    ) {
      alert("Percentage discount cannot exceed 100%.");
      return;
    }

    if (
      !formData.startDate ||
      !formData.endDate ||
      formData.endDate < formData.startDate
    ) {
      alert("Please enter a valid discount period.");
      return;
    }

    const discountData = {
      ...formData,
      code: normalizedCode,
      value:
        formData.type === "free_shipping"
          ? 0
          : Number(formData.value),
      minPurchase: Number(formData.minPurchase) || 0,
      usageLimit: Number(formData.usageLimit) || 0,
      used: editingDiscount?.used || 0,
    };

    if (editingDiscount) {
      setDiscounts((previous) =>
        previous.map((discount) =>
          discount.id === editingDiscount.id
            ? { ...discountData, id: editingDiscount.id }
            : discount
        )
      );
    } else {
      setDiscounts((previous) => [
        {
          ...discountData,
          id: Date.now(),
          used: 0,
        },
        ...previous,
      ]);
    }

    handleCloseModal();
  };

  // DELETE DISCOUNT
  const handleDelete = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this discount?"
    );

    if (!confirmed) return;

    setDiscounts((previous) =>
      previous.filter((discount) => discount.id !== id)
    );
  };

  return (
    <AdminLayout>
      <div className="space-y-6">

        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-4xl font-primary text-[#284333]">
              Discounts
            </h1>

            <p className="text-sm text-[#858779] mt-2">
              Create and manage promotions for your customers.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCreate}
            className="flex items-center justify-center gap-2 bg-[#284d3b] text-white px-5 py-3 rounded text-sm hover:bg-[#365b47] transition"
          >
            <FiPlus size={16} />
            Create discount
          </button>
        </div>

        {/* STATISTICS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

          {[
            {
              label: "Total discounts",
              value: totalDiscounts,
              note: "All promotional campaigns",
              icon: FiTag,
            },
            {
              label: "Active discounts",
              value: activeDiscounts,
              note: "Currently available",
              icon: FiGift,
            },
            {
              label: "Scheduled discounts",
              value: scheduledDiscounts,
              note: "Promotions coming soon",
              icon: FiCalendar,
            },
            {
              label: "Total redemptions",
              value: totalRedemptions,
              note: "Total codes redeemed",
              icon: FiTrendingUp,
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

        {/* DISCOUNT TABLE */}
        <div className="bg-[#fffefa] border border-[#deded3] rounded overflow-hidden">

          {/* TABS */}
          <div className="px-5 pt-5">
            <div className="flex gap-6 border-b border-[#deded3] text-sm overflow-x-auto">

              {[
                {
                  label: "All discounts",
                  value: "all",
                  count: totalDiscounts,
                },
                {
                  label: "Active",
                  value: "active",
                  count: activeDiscounts,
                },
                {
                  label: "Scheduled",
                  value: "scheduled",
                  count: scheduledDiscounts,
                },
                {
                  label: "Expired",
                  value: "expired",
                  count: discounts.filter(
                    (discount) => discount.status === "expired"
                  ).length,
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
                placeholder="Search discount code..."
                className="bg-transparent text-sm outline-none w-full"
              />
            </div>

            <div className="flex flex-wrap gap-2">

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="border border-[#deded3] rounded px-3 py-2 text-sm bg-white outline-none"
              >
                <option value="all">All discount types</option>
                <option value="percentage">Percentage</option>
                <option value="fixed">Fixed amount</option>
                <option value="free_shipping">Free shipping</option>
              </select>

            </div>
          </div>

          {/* TABLE */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left whitespace-nowrap">

              <thead className="bg-[#f0f1e9] text-[#858779] text-xs">
                <tr>
                  <th className="px-5 py-4">Discount code</th>
                  <th className="px-5 py-4">Discount value</th>
                  <th className="px-5 py-4">Minimum purchase</th>
                  <th className="px-5 py-4">Usage</th>
                  <th className="px-5 py-4">Valid period</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredDiscounts.map((discount) => (
                  <tr
                    key={discount.id}
                    className="border-b border-[#deded3] hover:bg-[#faf9f4] transition"
                  >
                    {/* DISCOUNT CODE */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded bg-[#e8eddf] flex items-center justify-center text-[#426653]">
                          {discount.type === "percentage" && (
                            <FiPercent size={18} />
                          )}

                          {discount.type === "fixed" && (
                            <FiDollarSign size={18} />
                          )}

                          {discount.type === "free_shipping" && (
                            <FiTruck size={18} />
                          )}
                        </div>

                        <div>
                          <p className="font-medium text-[#284333]">
                            {discount.code}
                          </p>

                          <p className="text-xs text-[#858779] mt-1">
                            ID: #{discount.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* DISCOUNT VALUE */}
                    <td className="px-5 py-4 text-[#284333] font-medium">
                      {getDiscountLabel(discount)}
                    </td>

                    {/* MINIMUM PURCHASE */}
                    <td className="px-5 py-4 text-[#526354]">
                      {discount.minPurchase > 0
                        ? formatCurrency(discount.minPurchase)
                        : "No minimum"}
                    </td>

                    {/* USAGE */}
                    <td className="px-5 py-4">
                      <p className="text-[#526354]">
                        {discount.used} / {discount.usageLimit || "∞"}
                      </p>

                      {discount.usageLimit > 0 && (
                        <div className="w-24 h-1.5 bg-[#edf0e7] rounded-full overflow-hidden mt-2">
                          <div
                            className="h-full bg-[#426653] rounded-full"
                            style={{
                              width: `${Math.min(
                                (discount.used / discount.usageLimit) * 100,
                                100
                              )}%`,
                            }}
                          />
                        </div>
                      )}
                    </td>

                    {/* VALID PERIOD */}
                    <td className="px-5 py-4 text-[#526354]">
                      <p>{formatDate(discount.startDate)}</p>

                      <p className="text-xs text-[#858779] mt-1">
                        Until {formatDate(discount.endDate)}
                      </p>
                    </td>

                    {/* STATUS */}
                    <td className="px-5 py-4">
                      <span
                        className={`px-2 py-1 rounded text-xs capitalize ${
                          discount.status === "active"
                            ? "bg-[#e8eddf] text-[#426653]"
                            : discount.status === "scheduled"
                            ? "bg-[#edf0e7] text-[#526354]"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {discount.status}
                      </span>
                    </td>

                    {/* ACTIONS */}
                    <td className="px-5 py-4">
                      <div className="flex justify-end items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleEdit(discount)}
                          title="Edit discount"
                          className="p-2 text-[#526354] hover:bg-[#e8eddf] rounded transition"
                        >
                          <FiEdit2 size={15} />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(discount.id)}
                          title="Delete discount"
                          className="p-2 text-[#858779] hover:bg-red-50 hover:text-red-600 rounded transition"
                        >
                          <FiTrash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredDiscounts.length === 0 && (
                  <tr>
                    <td
                      colSpan="7"
                      className="text-center py-12 text-[#858779]"
                    >
                      No discounts found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* TABLE FOOTER */}
          <div className="px-5 py-4 text-xs text-[#858779]">
            Showing {filteredDiscounts.length} of {totalDiscounts} discounts
          </div>
        </div>

        {/* DISCOUNT INSIGHTS */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">

          {/* MOST USED DISCOUNTS */}
          <div className="bg-[#fffefa] border border-[#deded3] rounded p-5">
            <h2 className="font-semibold text-[#284333] mb-5">
              Most used discounts
            </h2>

            {discounts
              .filter((discount) => discount.used > 0)
              .sort((a, b) => b.used - a.used)
              .slice(0, 3)
              .map((discount) => (
                <div
                  key={discount.id}
                  className="flex items-center justify-between gap-3 mb-5 last:mb-0"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded bg-[#e8eddf] flex items-center justify-center text-[#426653]">
                      <FiTag size={16} />
                    </div>

                    <div>
                      <p className="text-sm font-medium text-[#284333]">
                        {discount.code}
                      </p>

                      <p className="text-xs text-[#858779]">
                        {getDiscountLabel(discount)}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm font-medium text-[#284333]">
                    {discount.used} uses
                  </p>
                </div>
              ))}
          </div>

          {/* DISCOUNT TYPE SUMMARY */}
          <div className="bg-[#fffefa] border border-[#deded3] rounded p-5">
            <h2 className="font-semibold text-[#284333] mb-5">
              Discount type overview
            </h2>

            {[
              {
                label: "Percentage discount",
                type: "percentage",
              },
              {
                label: "Fixed amount",
                type: "fixed",
              },
              {
                label: "Free shipping",
                type: "free_shipping",
              },
            ].map((item) => {
              const count = discounts.filter(
                (discount) => discount.type === item.type
              ).length;

              return (
                <div key={item.type} className="mb-5 last:mb-0">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-[#526354]">
                      {item.label}
                    </span>

                    <span className="text-[#284333] font-medium">
                      {count} discounts
                    </span>
                  </div>

                  <div className="w-full h-2 bg-[#edf0e7] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#426653] rounded-full"
                      style={{
                        width: `${
                          totalDiscounts > 0
                            ? (count / totalDiscounts) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

        </div>

        {/* CREATE / EDIT MODAL */}
        {isModalOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) {
                handleCloseModal();
              }
            }}
          >
            <div className="bg-[#fffefa] border border-[#deded3] rounded w-full max-w-xl max-h-[90vh] overflow-y-auto">

              {/* MODAL HEADER */}
              <div className="flex items-center justify-between p-5 border-b border-[#deded3]">
                <div>
                  <h2 className="text-xl font-primary text-[#284333]">
                    {editingDiscount ? "Edit discount" : "Create discount"}
                  </h2>

                  <p className="text-xs text-[#858779] mt-1">
                    Set up your promotional campaign.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="text-[#858779] hover:text-[#284333] text-xl"
                >
                  &times;
                </button>
              </div>

              {/* MODAL FORM */}
              <form onSubmit={handleSubmit} className="p-5 space-y-5">

                {/* CODE */}
                <div>
                  <label className="block text-sm text-[#526354] mb-2">
                    Discount code
                  </label>

                  <input
                    type="text"
                    name="code"
                    value={formData.code}
                    onChange={handleChange}
                    placeholder="e.g. WELCOME10"
                    required
                    className="w-full border border-[#deded3] rounded px-3 py-3 text-sm uppercase outline-none focus:border-[#426653]"
                  />
                </div>

                {/* TYPE */}
                <div>
                  <label className="block text-sm text-[#526354] mb-2">
                    Discount type
                  </label>

                  <select
                    name="type"
                    value={formData.type}
                    onChange={handleChange}
                    className="w-full border border-[#deded3] rounded px-3 py-3 text-sm bg-white outline-none focus:border-[#426653]"
                  >
                    <option value="percentage">Percentage discount (%)</option>
                    <option value="fixed">Fixed amount ($)</option>
                    <option value="free_shipping">Free shipping</option>
                  </select>
                </div>

                {/* VALUE */}
                {formData.type !== "free_shipping" && (
                  <div>
                    <label className="block text-sm text-[#526354] mb-2">
                      Discount value
                    </label>

                    <input
                      type="number"
                      name="value"
                      value={formData.value}
                      onChange={handleChange}
                      min="1"
                      max={
                        formData.type === "percentage"
                          ? 100
                          : undefined
                      }
                      required
                      placeholder="Enter discount value"
                      className="w-full border border-[#deded3] rounded px-3 py-3 text-sm outline-none focus:border-[#426653]"
                    />
                  </div>
                )}

                {/* MINIMUM PURCHASE */}
                <div>
                  <label className="block text-sm text-[#526354] mb-2">
                    Minimum purchase ($)
                  </label>

                  <input
                    type="number"
                    name="minPurchase"
                    value={formData.minPurchase}
                    onChange={handleChange}
                    min="0"
                    className="w-full border border-[#deded3] rounded px-3 py-3 text-sm outline-none focus:border-[#426653]"
                  />
                </div>

                {/* USAGE LIMIT */}
                <div>
                  <label className="block text-sm text-[#526354] mb-2">
                    Usage limit
                  </label>

                  <input
                    type="number"
                    name="usageLimit"
                    value={formData.usageLimit}
                    onChange={handleChange}
                    min="0"
                    className="w-full border border-[#deded3] rounded px-3 py-3 text-sm outline-none focus:border-[#426653]"
                  />

                  <p className="text-xs text-[#858779] mt-1">
                    Enter 0 for unlimited usage.
                  </p>
                </div>

                {/* DATE */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-[#526354] mb-2">
                      Start date
                    </label>

                    <input
                      type="date"
                      name="startDate"
                      value={formData.startDate}
                      onChange={handleChange}
                      required
                      className="w-full border border-[#deded3] rounded px-3 py-3 text-sm outline-none focus:border-[#426653]"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-[#526354] mb-2">
                      End date
                    </label>

                    <input
                      type="date"
                      name="endDate"
                      value={formData.endDate}
                      onChange={handleChange}
                      min={formData.startDate || undefined}
                      required
                      className="w-full border border-[#deded3] rounded px-3 py-3 text-sm outline-none focus:border-[#426653]"
                    />
                  </div>
                </div>

                {/* STATUS */}
                <div>
                  <label className="block text-sm text-[#526354] mb-2">
                    Status
                  </label>

                  <select
                    name="status"
                    value={formData.status}
                    onChange={handleChange}
                    className="w-full border border-[#deded3] rounded px-3 py-3 text-sm bg-white outline-none focus:border-[#426653]"
                  >
                    <option value="active">Active</option>
                    <option value="scheduled">Scheduled</option>
                    <option value="expired">Expired</option>
                  </select>
                </div>

                {/* ACTIONS */}
                <div className="flex justify-end gap-3 pt-4 border-t border-[#deded3]">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="px-5 py-2.5 text-sm text-[#526354] border border-[#deded3] rounded hover:bg-[#f6f5ef] transition"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="px-5 py-2.5 text-sm text-white bg-[#284d3b] rounded hover:bg-[#365b47] transition"
                  >
                    {editingDiscount ? "Save changes" : "Create discount"}
                  </button>
                </div>

              </form>
            </div>
          </div>
        )}

      </div>
    </AdminLayout>
  );
}
