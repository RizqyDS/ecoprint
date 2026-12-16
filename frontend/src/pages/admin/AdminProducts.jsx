
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  FiPlus,
  FiSearch,
  FiDownload,
  FiTrash2,
  FiEdit2,
  FiPackage,
  FiArchive,
  FiAlertCircle,
  FiRefreshCw,
} from "react-icons/fi";

import AdminLayout from "../../components/admin/AdminLayout";
import { useAuth } from "../../context/useAuth";

const API_URL = "http://localhost:5001/api";

export default function AdminProducts() {
  const { token } = useAuth();
  const location = useLocation();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(
    location.state?.successMessage || ""
  );

  const [deletingId, setDeletingId] = useState(null);
  const [restoringId, setRestoringId] = useState(null);

  // Filters
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");

  // Fetch products from Neon
  useEffect(() => {
    if (!token) {
      return;
    }

    const controller = new AbortController();

    const fetchProducts = async () => {
      try {
        const response = await fetch(
          `${API_URL}/products/admin/all`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to fetch products."
          );
        }

        setProducts(data.products || []);
        setError("");
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(
            err.message || "Something went wrong."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchProducts();

    return () => controller.abort();
  }, [token]);

  // Product statistics
  const totalProducts = products.length;

  const activeProducts = products.filter(
    (product) => product.is_active
  ).length;

  const archivedProducts = products.filter(
    (product) => !product.is_active
  ).length;

  const totalStock = products.reduce(
    (total, product) =>
      total + Number(product.stock || 0),
    0
  );

  const lowStockProducts = products.filter(
    (product) =>
      product.is_active &&
      Number(product.stock || 0) > 0 &&
      Number(product.stock || 0) <= 8
  ).length;

  const totalSold = products.reduce(
    (total, product) =>
      total + Number(product.sold || 0),
    0
  );

  // Category label
  const getCategoryLabel = (category) => {
    const categories = {
      wear: "Wear & Carry",
      home: "Home & Living",
      gift: "Gift Card",
    };

    return categories[category] || category || "-";
  };

  // Stock status
  const getStockStatus = (stock) => {
    if (stock === 0) {
      return {
        label: "Out of stock",
        className: "bg-red-50 text-red-600",
      };
    }

    if (stock <= 8) {
      return {
        label: "Low stock",
        className: "bg-[#f7ecd5] text-[#a56a1c]",
      };
    }

    return {
      label: "In stock",
      className: "bg-[#e8eddf] text-[#426653]",
    };
  };

  // Filter products
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch = product.name
        ?.toLowerCase()
        .includes(search.toLowerCase());

      const matchesTab =
        activeTab === "all" ||
        (activeTab === "active" && product.is_active) ||
        (activeTab === "archived" && !product.is_active);

      const matchesCategory =
        selectedCategory === "all" ||
        product.category === selectedCategory;

      const stock = Number(product.stock || 0);

      let matchesStock = true;

      if (stockFilter === "available") {
        matchesStock = stock > 8;
      } else if (stockFilter === "low") {
        matchesStock = stock > 0 && stock <= 8;
      } else if (stockFilter === "out") {
        matchesStock = stock === 0;
      }

      return (
        matchesSearch &&
        matchesTab &&
        matchesCategory &&
        matchesStock
      );
    });
  }, [
    products,
    search,
    activeTab,
    selectedCategory,
    stockFilter,
  ]);

  // Export CSV
  const exportProducts = () => {
    const headers = [
      "ID",
      "Name",
      "Category",
      "Price",
      "Stock",
      "Material",
      "Status",
    ];

    const rows = filteredProducts.map((product) => [
      product.id,
      product.name,
      product.category,
      product.price,
      product.stock,
      product.material || "",
      product.is_active ? "Active" : "Archived",
    ]);

    const csvContent = [
      headers,
      ...rows,
    ]
      .map((row) =>
        row
          .map(
            (value) =>
              `"${String(value ?? "").replace(/"/g, '""')}"`
          )
          .join(",")
      )
      .join("\n");

    const blob = new Blob(
      ["\uFEFF" + csvContent],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "arkaz-products.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  // Delete product (Soft Delete)
  const handleDeleteProduct = async (product) => {
    const confirmed = window.confirm(
      `Are you sure you want to archive "${product.name}"?`
    );

    if (!confirmed) return;

    if (!token) {
      setError("Your session has expired. Please log in again.");
      return;
    }

    setDeletingId(product.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/products/${product.id}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to archive product."
        );
      }

      setProducts((prevProducts) =>
        prevProducts.map((item) =>
          String(item.id) === String(product.id)
            ? { ...item, is_active: false }
            : item
        )
      );

      setSuccess(
        `${product.name} has been successfully archived.`
      );
    } catch (err) {
      setError(
        err.message || "Something went wrong."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // Restore archived product
  const handleRestoreProduct = async (product) => {
    const confirmed = window.confirm(
      `Are you sure you want to restore "${product.name}"?`
    );

    if (!confirmed) return;

    if (!token) {
      setError("Your session has expired. Please log in again.");
      return;
    }

    setRestoringId(product.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/products/${product.id}/restore`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Failed to restore product."
        );
      }

      setProducts((prevProducts) =>
        prevProducts.map((item) =>
          String(item.id) === String(product.id)
            ? { ...item, is_active: true }
            : item
        )
      );

      setSuccess(
        `${product.name} has been successfully restored.`
      );
    } catch (err) {
      setError(
        err.message || "Something went wrong."
      );
    } finally {
      setRestoringId(null);
    }
  };

  // Loading state
  if (loading) {
    return (
      <AdminLayout>
        <div className="flex min-h-[400px] items-center justify-center">
          <p className="text-sm text-[#858779]">
            Loading products...
          </p>
        </div>
      </AdminLayout>
    );
  }

  // Main page
  return (
    <AdminLayout>
      <div className="space-y-6 pb-10">

        {/* HEADER */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-semibold text-[#284333]">
              Products
            </h1>
            <p className="mt-1 text-sm text-[#858779]">
              Manage your botanical product collection.
            </p>
          </div>

          <Link
            to="/admin/products/new"
            className="inline-flex items-center justify-center gap-2 rounded bg-[#284d3b] px-5 py-3 text-sm font-medium text-white transition hover:bg-[#1f3d2e]"
          >
            <FiPlus size={17} />
            Add Product
          </Link>
        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="flex items-center gap-3 rounded border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <FiAlertCircle size={18} />
            {error}
          </div>
        )}

        {/* SUCCESS MESSAGE */}
        {success && (
          <div className="flex items-center justify-between gap-3 rounded border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            <p>{success}</p>

            <button
              type="button"
              onClick={() => setSuccess("")}
              className="font-medium hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* STATISTICS */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <div className="rounded border border-[#deded3] bg-[#fffefa] p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#858779]">
                Total products
              </p>
              <FiPackage className="text-[#426653]" size={19} />
            </div>

            <h2 className="mt-3 text-3xl text-[#284333]">
              {totalProducts}
            </h2>

            <p className="mt-2 text-xs text-[#858779]">
              Products in database
            </p>
          </div>

          <div className="rounded border border-[#deded3] bg-[#fffefa] p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#858779]">
                Active products
              </p>
              <FiPackage className="text-[#426653]" size={19} />
            </div>

            <h2 className="mt-3 text-3xl text-[#284333]">
              {activeProducts}
            </h2>

            <p className="mt-2 text-xs text-[#426653]">
              Currently available
            </p>
          </div>

          <div className="rounded border border-[#deded3] bg-[#fffefa] p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#858779]">
                Total inventory
              </p>
              <FiArchive className="text-[#426653]" size={19} />
            </div>

            <h2 className="mt-3 text-3xl text-[#284333]">
              {totalStock}
            </h2>

            <p className="mt-2 text-xs text-[#858779]">
              Available pieces
            </p>
          </div>

          <div className="rounded border border-[#deded3] bg-[#fffefa] p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#858779]">
                Low stock products
              </p>
              <FiAlertCircle className="text-[#a56a1c]" size={19} />
            </div>

            <h2 className="mt-3 text-3xl text-[#284333]">
              {lowStockProducts}
            </h2>

            <p className="mt-2 text-xs text-[#a56a1c]">
              8 pieces or fewer
            </p>
          </div>

        </div>

        {/* LOW STOCK NOTICE */}
        {lowStockProducts > 0 && (
          <div className="flex items-center gap-3 rounded bg-[#f7ecd5] p-4 text-sm text-[#66502e]">
            <FiAlertCircle size={19} />

            <p>
              A little room to replenish. {lowStockProducts} products
              are running low.
            </p>
          </div>
        )}

        {/* PRODUCT TABLE */}
        <div className="overflow-hidden rounded border border-[#deded3] bg-[#fffefa]">

          {/* TABS */}
          <div className="px-5 pt-5">
            <div className="flex items-center gap-6 overflow-x-auto border-b border-[#deded3] text-sm">

              {[
                {
                  label: "All products",
                  value: "all",
                  count: totalProducts,
                },
                {
                  label: "Active",
                  value: "active",
                  count: activeProducts,
                },
                {
                  label: "Archived",
                  value: "archived",
                  count: archivedProducts,
                },
              ].map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setActiveTab(tab.value)}
                  className={`whitespace-nowrap pb-3 transition ${
                    activeTab === tab.value
                      ? "border-b-2 border-[#284d3b] font-semibold text-[#284d3b]"
                      : "text-[#858779] hover:text-[#284d3b]"
                  }`}
                >
                  {tab.label} {tab.count}
                </button>
              ))}

            </div>
          </div>

          {/* SEARCH AND FILTER */}
          <div className="flex flex-col justify-between gap-3 p-5 lg:flex-row">

            <div className="relative w-full lg:max-w-sm">
              <FiSearch
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#858779]"
                size={17}
              />

              <input
                type="text"
                placeholder="Search product name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded bg-[#f6f5ef] py-3 pl-11 pr-4 text-sm outline-none focus:ring-1 focus:ring-[#426653]"
              />
            </div>

            <div className="flex flex-wrap gap-2">

              {/* CATEGORY FILTER */}
              <select
                value={selectedCategory}
                onChange={(e) =>
                  setSelectedCategory(e.target.value)
                }
                className="rounded border border-[#deded3] bg-white px-3 py-2 text-sm outline-none"
              >
                <option value="all">All collections</option>
                <option value="wear">Wear & Carry</option>
                <option value="home">Home & Living</option>
                <option value="gift">Gift Card</option>
              </select>

              {/* STOCK FILTER */}
              <select
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value)}
                className="rounded border border-[#deded3] bg-white px-3 py-2 text-sm outline-none"
              >
                <option value="all">All stock</option>
                <option value="available">Available</option>
                <option value="low">Low stock</option>
                <option value="out">Out of stock</option>
              </select>

              {/* EXPORT */}
              <button
                type="button"
                onClick={exportProducts}
                className="inline-flex items-center gap-2 rounded border border-[#deded3] px-4 py-2 text-sm transition hover:bg-[#f6f5ef]"
              >
                <FiDownload size={16} />
                Export
              </button>

            </div>
          </div>

          {/* TABLE */}
          <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap text-left text-sm">

              <thead className="bg-[#f0f1e9] text-xs text-[#858779]">
                <tr>
                  <th className="px-5 py-4">Product</th>
                  <th className="px-5 py-4">Collection</th>
                  <th className="px-5 py-4">Price</th>
                  <th className="px-5 py-4">Available</th>
                  <th className="px-5 py-4">Sold</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredProducts.map((product) => {
                  const stockStatus = getStockStatus(
                    Number(product.stock || 0)
                  );

                  const status = product.is_active
                    ? "active"
                    : "archived";

                  return (
                    <tr
                      key={product.id}
                      className="border-b border-[#deded3] transition hover:bg-[#faf9f4]"
                    >

                      {/* PRODUCT */}
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">

                          {product.image_url ? (
                            <img
                              src={product.image_url}
                              alt={product.name}
                              className="h-12 w-12 rounded object-cover"
                            />
                          ) : (
                            <div className="flex h-12 w-12 items-center justify-center rounded bg-[#f0f1e9] text-xs text-[#858779]">
                              No image
                            </div>
                          )}

                          <div>
                            <p className="font-medium text-[#284333]">
                              {product.name}
                            </p>

                            <p className="mt-1 text-xs text-[#858779]">
                              ECO-{String(product.id).padStart(4, "0")}
                            </p>
                          </div>

                        </div>
                      </td>

                      {/* CATEGORY */}
                      <td className="px-5 py-3 text-[#526354]">
                        {getCategoryLabel(product.category)}
                      </td>

                      {/* PRICE */}
                      <td className="px-5 py-3 text-[#526354]">
                        ${Number(product.price || 0).toFixed(2)}
                      </td>

                      {/* STOCK */}
                      <td className="px-5 py-3">
                        <span
                          className={`rounded px-2 py-1 text-xs ${stockStatus.className}`}
                        >
                          {stockStatus.label}
                        </span>
                      </td>

                      {/* SOLD */}
                      <td className="px-5 py-3 text-[#526354]">
                        {product.sold || 0}
                      </td>

                      {/* STATUS */}
                      <td className="px-5 py-3">
                        <span
                          className={`rounded px-2 py-1 text-xs ${
                            status === "active"
                              ? "bg-[#e8eddf] text-[#426653]"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {status.charAt(0).toUpperCase() +
                            status.slice(1)}
                        </span>
                      </td>

                      {/* ACTION */}
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">

                          <Link
                            to={`/admin/products/edit/${product.id}`}
                            className="inline-flex items-center gap-1 text-sm font-medium text-[#426653] transition hover:text-[#284333]"
                          >
                            <FiEdit2 size={14} />
                            Edit
                          </Link>

                          {product.is_active ? (
                            <button
                              type="button"
                              onClick={() =>
                                handleDeleteProduct(product)
                              }
                              disabled={deletingId === product.id}
                              title="Archive product"
                              className="inline-flex items-center gap-1 text-sm text-red-600 transition hover:text-red-800 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <FiTrash2 size={14} />

                              {deletingId === product.id
                                ? "Archiving..."
                                : "Delete"}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handleRestoreProduct(product)
                              }
                              disabled={restoringId === product.id}
                              title="Restore product"
                              className="inline-flex items-center gap-1 text-sm font-medium text-[#426653] transition hover:text-[#284333] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <FiRefreshCw size={14} />

                              {restoringId === product.id
                                ? "Restoring..."
                                : "Restore"}
                            </button>
                          )}

                        </div>
                      </td>

                    </tr>
                  );
                })}

                {/* EMPTY STATE */}
                {filteredProducts.length === 0 && (
                  <tr>
                    <td
                      colSpan="7"
                      className="py-12 text-center text-[#858779]"
                    >
                      No products found.
                    </td>
                  </tr>
                )}

              </tbody>
            </table>
          </div>

          {/* TABLE FOOTER */}
          <div className="px-5 py-4 text-xs text-[#858779]">
            Showing {filteredProducts.length} of {totalProducts} products
          </div>

        </div>

        {/* INVENTORY NOTES */}
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">

          {/* LOW STOCK */}
          <div className="rounded border border-[#deded3] bg-[#fffefa] p-5">

            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-semibold text-[#284333]">
                Small-batch planning
              </h2>

              <span className="text-xs text-[#858779]">
                Inventory notes
              </span>
            </div>

            {products
              .filter(
                (product) =>
                  product.is_active &&
                  Number(product.stock || 0) > 0 &&
                  Number(product.stock || 0) <= 8
              )
              .slice(0, 3)
              .map((product) => (
                <div
                  key={product.id}
                  className="mb-5 last:mb-0"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm text-[#284333]">
                      {product.name}
                    </p>

                    <span className="rounded bg-[#f7ecd5] px-2 py-1 text-xs text-[#a56a1c]">
                      {product.stock} available
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-[#858779]">
                    Review stock before replenishing.
                  </p>
                </div>
              ))}

            {lowStockProducts === 0 && (
              <p className="text-sm text-[#858779]">
                All products have sufficient stock.
              </p>
            )}

          </div>

          {/* COLLECTION SUMMARY */}
          <div className="rounded border border-[#deded3] bg-[#fffefa] p-5">

            <h2 className="mb-5 font-semibold text-[#284333]">
              Collection overview
            </h2>

            {[
              { label: "Wear & Carry", value: "wear" },
              { label: "Home & Living", value: "home" },
              { label: "Gift Card", value: "gift" },
            ].map((category) => {
              const count = products.filter(
                (product) =>
                  product.category === category.value
              ).length;

              return (
                <div
                  key={category.value}
                  className="mb-5 last:mb-0"
                >
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-[#526354]">
                      {category.label}
                    </span>

                    <span className="font-medium text-[#284333]">
                      {count} products
                    </span>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#edf0e7]">
                    <div
                      className="h-full rounded-full bg-[#426653]"
                      style={{
                        width: `${
                          totalProducts > 0
                            ? (count / totalProducts) * 100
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

        {/* SALES SUMMARY */}
        <div className="rounded border border-[#deded3] bg-[#fffefa] p-5">
          <p className="text-xs text-[#858779]">
            Pieces sold
          </p>

          <h2 className="mt-2 text-3xl text-[#284333]">
            {totalSold}
          </h2>

          <p className="mt-2 text-xs text-[#426653]">
            Total recorded sales
          </p>
        </div>

      </div>
    </AdminLayout>
  );
}
