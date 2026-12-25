import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiTag,
  FiPlus,
  FiPercent,
  FiDollarSign,
  FiSearch,
  FiEdit2,
  FiTrash2,
  FiCalendar,
  FiGift,
  FiTrendingUp,
  FiRefreshCw,
  FiX,
  FiAlertCircle,
} from "react-icons/fi";

import AdminLayout from "../../components/admin/AdminLayout";

const API_URL = "http://localhost:5001/api";

const emptyForm = {
  code: "",
  description: "",
  discount_type: "percentage",
  discount_value: "",
  min_purchase: "0",
  max_discount: "",
  usage_limit: "100",
  starts_at: "",
  expires_at: "",
  is_active: true,
};

const formatCurrency = (amount) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const formatDate = (date) => {
  if (!date) return "No expiration";

  return new Date(date).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const toDateInput = (date) => {
  if (!date) return "";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return "";

  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const getDiscountStatus = (discount) => {
  if (!discount.is_active) return "inactive";

  const now = Date.now();
  const start = new Date(discount.starts_at).getTime();
  const end = discount.expires_at
    ? new Date(discount.expires_at).getTime()
    : null;

  if (start > now) return "scheduled";
  if (end && end < now) return "expired";

  return "active";
};

const getStatusStyle = (status) => {
  const styles = {
    active: "bg-[#e8eddf] text-[#426653]",
    scheduled: "bg-blue-50 text-blue-700",
    expired: "bg-gray-100 text-gray-500",
    inactive: "bg-red-50 text-red-600",
  };

  return styles[status] || styles.inactive;
};

function StatCard({ label, value, note, icon: Icon }) {
  return (
    <div className="bg-[#fffefa] border border-[#deded3] rounded-xl p-5">
      <div className="flex justify-between items-center">
        <p className="text-xs text-[#858779]">{label}</p>
        <Icon size={19} className="text-[#426653]" />
      </div>

      <h2 className="text-3xl font-semibold text-[#284333] mt-3">
        {value}
      </h2>

      <p className="text-xs text-[#858779] mt-2">{note}</p>
    </div>
  );
}

export default function Discounts() {
  const [discounts, setDiscounts] = useState([]);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDiscount, setEditingDiscount] = useState(null);
  const [formData, setFormData] = useState(emptyForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // FETCH DISCOUNTS
  const fetchDiscounts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("arkaz-token");

      const response = await fetch(`${API_URL}/discounts`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to fetch discounts.");
      }

      setDiscounts(
        Array.isArray(result.discounts) ? result.discounts : []
      );
    } catch (err) {
      setError(err.message || "Failed to load discounts.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDiscounts();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchDiscounts]);

  // DERIVED STATISTICS
  const discountsWithStatus = useMemo(
    () =>
      discounts.map((discount) => ({
        ...discount,
        status: getDiscountStatus(discount),
      })),
    [discounts]
  );

  const totalDiscounts = discounts.length;

  const activeDiscounts = discountsWithStatus.filter(
    (discount) => discount.status === "active"
  ).length;

  const scheduledDiscounts = discountsWithStatus.filter(
    (discount) => discount.status === "scheduled"
  ).length;

  const expiredDiscounts = discountsWithStatus.filter(
    (discount) => discount.status === "expired"
  ).length;

  const inactiveDiscounts = discountsWithStatus.filter(
    (discount) => discount.status === "inactive"
  ).length;

  const totalRedemptions = discounts.reduce(
    (total, discount) =>
      total + (Number(discount.usage_count) || 0),
    0
  );

  // FILTER
  const filteredDiscounts = useMemo(() => {
    return discountsWithStatus.filter((discount) => {
      const searchValue = search.toLowerCase();

      const matchSearch =
        discount.code.toLowerCase().includes(searchValue) ||
        (discount.description || "").toLowerCase().includes(searchValue);

      const matchTab =
        activeTab === "all" || discount.status === activeTab;

      const matchType =
        typeFilter === "all" ||
        discount.discount_type === typeFilter;

      return matchSearch && matchTab && matchType;
    });
  }, [discountsWithStatus, search, activeTab, typeFilter]);

  // DISCOUNT LABEL
  const getDiscountLabel = (discount) => {
    if (discount.discount_type === "percentage") {
      return `${Number(discount.discount_value)}% OFF`;
    }

    return `${formatCurrency(discount.discount_value)} OFF`;
  };

  // OPEN CREATE
  const handleCreate = () => {
    setEditingDiscount(null);

    setFormData({
      ...emptyForm,
      starts_at: toDateInput(new Date()),
    });

    setIsModalOpen(true);
  };

  // OPEN EDIT
  const handleEdit = (discount) => {
    setEditingDiscount(discount);

    setFormData({
      code: discount.code || "",
      description: discount.description || "",
      discount_type: discount.discount_type,
      discount_value: discount.discount_value,
      min_purchase: discount.min_purchase,
      max_discount: discount.max_discount ?? "",
      usage_limit: discount.usage_limit ?? "",
      starts_at: toDateInput(discount.starts_at),
      expires_at: toDateInput(discount.expires_at),
      is_active: discount.is_active,
    });

    setIsModalOpen(true);
  };

  // CLOSE MODAL
  const handleCloseModal = () => {
    if (saving) return;

    setIsModalOpen(false);
    setEditingDiscount(null);
    setFormData(emptyForm);
  };

  // FORM CHANGE
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // SAVE DISCOUNT
  const handleSubmit = async (e) => {
    e.preventDefault();

    const normalizedCode = formData.code.trim().toUpperCase();

    if (!normalizedCode) {
      alert("Please enter a discount code.");
      return;
    }

    if (!/^[A-Z0-9_-]+$/.test(normalizedCode)) {
      alert("Code may only contain letters, numbers, hyphens, and underscores.");
      return;
    }

    const value = Number(formData.discount_value);
    const minimum = Number(formData.min_purchase);

    const maximum =
      formData.discount_type === "percentage" &&
      formData.max_discount !== ""
        ? Number(formData.max_discount)
        : null;

    const limit =
      formData.usage_limit === ""
        ? null
        : Number(formData.usage_limit);

    if (!Number.isFinite(value) || value <= 0) {
      alert("Please enter a valid discount value.");
      return;
    }

    if (
      formData.discount_type === "percentage" &&
      value > 100
    ) {
      alert("Percentage discount cannot exceed 100%.");
      return;
    }

    if (!Number.isFinite(minimum) || minimum < 0) {
      alert("Minimum purchase cannot be negative.");
      return;
    }

    if (
      maximum !== null &&
      (!Number.isFinite(maximum) || maximum <= 0)
    ) {
      alert("Maximum discount must be greater than zero.");
      return;
    }

    if (
      limit !== null &&
      (!Number.isInteger(limit) || limit <= 0)
    ) {
      alert("Usage limit must be a positive integer.");
      return;
    }

    if (!formData.starts_at) {
      alert("Please enter a start date.");
      return;
    }

    if (
      formData.expires_at &&
      formData.expires_at <= formData.starts_at
    ) {
      alert("Expiration date must be after the start date.");
      return;
    }

    const payload = {
      code: normalizedCode,
      description: formData.description.trim(),
      discount_type: formData.discount_type,
      discount_value: value,
      min_purchase: minimum,
      max_discount: maximum,
      usage_limit: limit,
      starts_at: `${formData.starts_at}T00:00:00+07:00`,
      expires_at: formData.expires_at
        ? `${formData.expires_at}T23:59:59+07:00`
        : null,
      is_active: formData.is_active,
    };

    try {
      setSaving(true);

      const token = localStorage.getItem("arkaz-token");

      const url = editingDiscount
        ? `${API_URL}/discounts/${editingDiscount.id}`
        : `${API_URL}/discounts`;

      const response = await fetch(url, {
        method: editingDiscount ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to save discount.");
      }

      await fetchDiscounts();

      setIsModalOpen(false);
      setEditingDiscount(null);
      setFormData(emptyForm);

      alert(
        editingDiscount
          ? "Discount updated successfully."
          : "Discount created successfully."
      );
    } catch (err) {
      alert(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  // TOGGLE STATUS
  const handleToggleStatus = async (discount) => {
    const confirmed = window.confirm(
      `Are you sure you want to ${
        discount.is_active ? "deactivate" : "activate"
      } ${discount.code}?`
    );

    if (!confirmed) return;

    try {
      const token = localStorage.getItem("arkaz-token");

      const response = await fetch(
        `${API_URL}/discounts/${discount.id}/toggle-status`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to update status.");
      }

      await fetchDiscounts();
    } catch (err) {
      alert(err.message || "Failed to update discount status.");
    }
  };

  // DELETE
  const handleDelete = async (id, code) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${code}? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      const token = localStorage.getItem("arkaz-token");

      const response = await fetch(`${API_URL}/discounts/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to delete discount.");
      }

      await fetchDiscounts();
    } catch (err) {
      alert(err.message || "Failed to delete discount.");
    }
  };

  // INSIGHTS
  const mostUsedDiscounts = useMemo(
    () =>
      [...discounts]
        .filter((discount) => Number(discount.usage_count) > 0)
        .sort(
          (a, b) =>
            Number(b.usage_count) - Number(a.usage_count)
        )
        .slice(0, 3),
    [discounts]
  );

  const discountTypes = [
    { label: "Percentage discount", type: "percentage" },
    { label: "Fixed amount", type: "fixed" },
  ];

  return (
    <AdminLayout>
      <div className="space-y-6">

        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-primary text-[#284333]">
              Discounts
            </h1>

            <p className="text-sm text-[#858779] mt-2">
              Create and manage promotions for your customers.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={fetchDiscounts}
              disabled={loading}
              className="flex items-center justify-center gap-2 border border-[#deded3] text-[#284333] px-4 py-3 rounded-xl text-sm hover:bg-[#f6f5ef] transition disabled:opacity-50"
            >
              <FiRefreshCw className={loading ? "animate-spin" : ""} />
              Refresh
            </button>

            <button
              type="button"
              onClick={handleCreate}
              className="flex items-center justify-center gap-2 bg-[#284d3b] text-white px-5 py-3 rounded-xl text-sm hover:bg-[#365b47] transition"
            >
              <FiPlus size={16} />
              Create discount
            </button>
          </div>
        </div>

        {/* ERROR */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3 text-red-700">
            <FiAlertCircle className="mt-0.5 shrink-0" />

            <div className="flex-1">
              <p className="text-sm font-semibold">
                Failed to load discounts
              </p>
              <p className="text-sm mt-1">{error}</p>
            </div>

            <button
              type="button"
              onClick={fetchDiscounts}
              className="text-sm underline font-semibold"
            >
              Try again
            </button>
          </div>
        )}

        {/* STATISTICS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard
            label="Total discounts"
            value={totalDiscounts}
            note="All promotional campaigns"
            icon={FiTag}
          />

          <StatCard
            label="Active discounts"
            value={activeDiscounts}
            note="Currently available"
            icon={FiGift}
          />

          <StatCard
            label="Scheduled discounts"
            value={scheduledDiscounts}
            note="Promotions coming soon"
            icon={FiCalendar}
          />

          <StatCard
            label="Total redemptions"
            value={totalRedemptions}
            note="Total codes redeemed"
            icon={FiTrendingUp}
          />
        </div>

        {/* TABLE */}
        <div className="bg-[#fffefa] border border-[#deded3] rounded-xl overflow-hidden">

          {/* TABS */}
          <div className="px-5 pt-5">
            <div className="flex gap-6 border-b border-[#deded3] text-sm overflow-x-auto">
              {[
                { label: "All discounts", value: "all", count: totalDiscounts },
                { label: "Active", value: "active", count: activeDiscounts },
                { label: "Scheduled", value: "scheduled", count: scheduledDiscounts },
                { label: "Expired", value: "expired", count: expiredDiscounts },
                { label: "Inactive", value: "inactive", count: inactiveDiscounts },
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
                  {tab.label} ({tab.count})
                </button>
              ))}
            </div>
          </div>

          {/* SEARCH AND FILTER */}
          <div className="p-5 flex flex-col lg:flex-row gap-3 justify-between">
            <div className="flex items-center gap-2 bg-[#f6f5ef] px-3 py-3 rounded-xl w-full lg:max-w-sm">
              <FiSearch className="text-[#858779]" />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search discount code..."
                className="bg-transparent text-sm outline-none w-full"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="border border-[#deded3] rounded-xl px-3 py-2 text-sm bg-white outline-none"
            >
              <option value="all">All discount types</option>
              <option value="percentage">Percentage</option>
              <option value="fixed">Fixed amount</option>
            </select>
          </div>

          {/* TABLE CONTENT */}
          {loading ? (
            <div className="py-16 text-center">
              <FiRefreshCw className="animate-spin mx-auto text-3xl text-[#426653]" />
              <p className="text-sm text-[#858779] mt-3">
                Loading discounts...
              </p>
            </div>
          ) : (
            <>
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
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-[#e8eddf] flex items-center justify-center text-[#426653]">
                              {discount.discount_type === "percentage" ? (
                                <FiPercent size={18} />
                              ) : (
                                <FiDollarSign size={18} />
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

                        <td className="px-5 py-4 text-[#284333] font-medium">
                          {getDiscountLabel(discount)}

                          {discount.discount_type === "percentage" &&
                            discount.max_discount && (
                              <p className="text-xs text-[#858779] mt-1">
                                Max. {formatCurrency(discount.max_discount)}
                              </p>
                            )}
                        </td>

                        <td className="px-5 py-4 text-[#526354]">
                          {Number(discount.min_purchase) > 0
                            ? formatCurrency(discount.min_purchase)
                            : "No minimum"}
                        </td>

                        <td className="px-5 py-4">
                          <p className="text-[#526354]">
                            {discount.usage_count} / {discount.usage_limit ?? "∞"}
                          </p>

                          {discount.usage_limit && (
                            <div className="w-24 h-1.5 bg-[#edf0e7] rounded-full overflow-hidden mt-2">
                              <div
                                className="h-full bg-[#426653] rounded-full"
                                style={{
                                  width: `${Math.min(
                                    (Number(discount.usage_count) /
                                      Number(discount.usage_limit)) *
                                      100,
                                    100
                                  )}%`,
                                }}
                              />
                            </div>
                          )}
                        </td>

                        <td className="px-5 py-4 text-[#526354]">
                          <p>{formatDate(discount.starts_at)}</p>

                          <p className="text-xs text-[#858779] mt-1">
                            Until {formatDate(discount.expires_at)}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs capitalize ${getStatusStyle(
                              discount.status
                            )}`}
                          >
                            {discount.status}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex justify-end items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(discount)}
                              title={
                                discount.is_active
                                  ? "Deactivate discount"
                                  : "Activate discount"
                              }
                              className="px-2 py-2 text-xs text-[#426653] hover:bg-[#e8eddf] rounded-lg transition"
                            >
                              {discount.is_active ? "Disable" : "Enable"}
                            </button>

                            <button
                              type="button"
                              onClick={() => handleEdit(discount)}
                              title="Edit discount"
                              className="p-2 text-[#526354] hover:bg-[#e8eddf] rounded-lg transition"
                            >
                              <FiEdit2 size={15} />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleDelete(discount.id, discount.code)
                              }
                              title="Delete discount"
                              className="p-2 text-[#858779] hover:bg-red-50 hover:text-red-600 rounded-lg transition"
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

              <div className="px-5 py-4 text-xs text-[#858779]">
                Showing {filteredDiscounts.length} of {totalDiscounts} discounts
              </div>
            </>
          )}
        </div>

        {/* INSIGHTS */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">

          <div className="bg-[#fffefa] border border-[#deded3] rounded-xl p-5">
            <h2 className="font-semibold text-[#284333] mb-5">
              Most used discounts
            </h2>

            {mostUsedDiscounts.length === 0 ? (
              <p className="text-sm text-[#858779] py-5 text-center">
                No redemption data available.
              </p>
            ) : (
              mostUsedDiscounts.map((discount) => (
                <div
                  key={discount.id}
                  className="flex items-center justify-between gap-3 mb-5 last:mb-0"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#e8eddf] flex items-center justify-center text-[#426653]">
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
                    {discount.usage_count} uses
                  </p>
                </div>
              ))
            )}
          </div>

          <div className="bg-[#fffefa] border border-[#deded3] rounded-xl p-5">
            <h2 className="font-semibold text-[#284333] mb-5">
              Discount type overview
            </h2>

            {discountTypes.map((item) => {
              const count = discounts.filter(
                (discount) =>
                  discount.discount_type === item.type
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
            <div className="bg-[#fffefa] border border-[#deded3] rounded-xl w-full max-w-xl max-h-[90vh] overflow-y-auto">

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
                  className="text-[#858779] hover:text-[#284333]"
                >
                  <FiX size={22} />
                </button>
              </div>

              {/* FORM */}
              <form onSubmit={handleSubmit} className="p-5 space-y-5">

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
                    maxLength={50}
                    className="w-full border border-[#deded3] rounded-xl px-3 py-3 text-sm uppercase outline-none focus:border-[#426653]"
                  />
                </div>

                <div>
                  <label className="block text-sm text-[#526354] mb-2">
                    Description
                  </label>

                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    rows="2"
                    placeholder="Describe this promotion..."
                    className="w-full border border-[#deded3] rounded-xl px-3 py-3 text-sm outline-none focus:border-[#426653]"
                  />
                </div>

                <div>
                  <label className="block text-sm text-[#526354] mb-2">
                    Discount type
                  </label>

                  <select
                    name="discount_type"
                    value={formData.discount_type}
                    onChange={handleChange}
                    className="w-full border border-[#deded3] rounded-xl px-3 py-3 text-sm bg-white outline-none focus:border-[#426653]"
                  >
                    <option value="percentage">
                      Percentage discount (%)
                    </option>
                    <option value="fixed">
                      Fixed amount (IDR)
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm text-[#526354] mb-2">
                    Discount value
                  </label>

                  <input
                    type="number"
                    name="discount_value"
                    value={formData.discount_value}
                    onChange={handleChange}
                    min="0.01"
                    max={
                      formData.discount_type === "percentage"
                        ? 100
                        : undefined
                    }
                    step="any"
                    required
                    placeholder="Enter discount value"
                    className="w-full border border-[#deded3] rounded-xl px-3 py-3 text-sm outline-none focus:border-[#426653]"
                  />
                </div>

                {formData.discount_type === "percentage" && (
                  <div>
                    <label className="block text-sm text-[#526354] mb-2">
                      Maximum discount (IDR)
                    </label>

                    <input
                      type="number"
                      name="max_discount"
                      value={formData.max_discount}
                      onChange={handleChange}
                      min="1"
                      step="any"
                      placeholder="Leave empty for no maximum"
                      className="w-full border border-[#deded3] rounded-xl px-3 py-3 text-sm outline-none focus:border-[#426653]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm text-[#526354] mb-2">
                    Minimum purchase (IDR)
                  </label>

                  <input
                    type="number"
                    name="min_purchase"
                    value={formData.min_purchase}
                    onChange={handleChange}
                    min="0"
                    step="any"
                    className="w-full border border-[#deded3] rounded-xl px-3 py-3 text-sm outline-none focus:border-[#426653]"
                  />
                </div>

                <div>
                  <label className="block text-sm text-[#526354] mb-2">
                    Usage limit
                  </label>

                  <input
                    type="number"
                    name="usage_limit"
                    value={formData.usage_limit}
                    onChange={handleChange}
                    min="1"
                    step="1"
                    placeholder="Leave empty for unlimited usage"
                    className="w-full border border-[#deded3] rounded-xl px-3 py-3 text-sm outline-none focus:border-[#426653]"
                  />

                  <p className="text-xs text-[#858779] mt-1">
                    Leave empty for unlimited usage.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-[#526354] mb-2">
                      Start date
                    </label>

                    <input
                      type="date"
                      name="starts_at"
                      value={formData.starts_at}
                      onChange={handleChange}
                      required
                      className="w-full border border-[#deded3] rounded-xl px-3 py-3 text-sm outline-none focus:border-[#426653]"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-[#526354] mb-2">
                      End date
                    </label>

                    <input
                      type="date"
                      name="expires_at"
                      value={formData.expires_at}
                      onChange={handleChange}
                      min={formData.starts_at || undefined}
                      className="w-full border border-[#deded3] rounded-xl px-3 py-3 text-sm outline-none focus:border-[#426653]"
                    />

                    <p className="text-xs text-[#858779] mt-1">
                      Optional. Leave empty for no expiration.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-sm text-[#526354] mb-2">
                    Status
                  </label>

                  <select
                    name="is_active"
                    value={String(formData.is_active)}
                    onChange={(e) =>
                      setFormData((previous) => ({
                        ...previous,
                        is_active: e.target.value === "true",
                      }))
                    }
                    className="w-full border border-[#deded3] rounded-xl px-3 py-3 text-sm bg-white outline-none focus:border-[#426653]"
                  >
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>

                {/* ACTIONS */}
                <div className="flex justify-end gap-3 pt-4 border-t border-[#deded3]">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    disabled={saving}
                    className="px-5 py-2.5 text-sm text-[#526354] border border-[#deded3] rounded-xl hover:bg-[#f6f5ef] transition disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2.5 text-sm text-white bg-[#284d3b] rounded-xl hover:bg-[#365b47] transition disabled:opacity-60"
                  >
                    {saving
                      ? "Saving..."
                      : editingDiscount
                        ? "Save changes"
                        : "Create discount"}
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
