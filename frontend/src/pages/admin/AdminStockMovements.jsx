
import { useEffect, useState } from "react";
import AdminLayout from "../../components/admin/AdminLayout";

import {
  FiSearch,
  FiRefreshCw,
  FiChevronLeft,
  FiChevronRight,
} from "react-icons/fi";

const API_BASE = "http://localhost:5001/api";
const ITEMS_PER_PAGE = 10;

export default function AdminStockMovements() {
  const [movements, setMovements] = useState([]);
  const [products, setProducts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // FILTER STATES
  const [search, setSearch] = useState("");
  const [movementType, setMovementType] = useState("all");
  const [productId, setProductId] = useState("all");

  // PAGINATION
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: ITEMS_PER_PAGE,
    totalPages: 0,
  });

  const [refreshKey, setRefreshKey] = useState(0);

  // ==========================================
  // FETCH PRODUCTS FOR FILTER
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    const loadProducts = async () => {
      try {
        const response = await fetch(
          `${API_BASE}/products`,
          {
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error("Failed to fetch products.");
        }

        const productList = Array.isArray(data)
          ? data
          : data.products || [];

        setProducts(productList);
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Load products error:", err);
        }
      }
    };

    loadProducts();

    return () => controller.abort();
  }, []);

  // ==========================================
  // FETCH STOCK MOVEMENTS
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    const loadMovements = async () => {
      try {
        const token = localStorage.getItem("arkaz-token");

        const params = new URLSearchParams({
          page: String(page),
          limit: String(ITEMS_PER_PAGE),
        });

        if (search.trim()) {
          params.append("search", search.trim());
        }

        if (movementType !== "all") {
          params.append("movement_type", movementType);
        }

        if (productId !== "all") {
          params.append("product_id", productId);
        }

        const response = await fetch(
          `${API_BASE}/stock-movements?${params.toString()}`,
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
            data.message || "Failed to fetch stock movements."
          );
        }

        setMovements(data.movements || []);

        setPagination(
          data.pagination || {
            total: 0,
            page: 1,
            limit: ITEMS_PER_PAGE,
            totalPages: 0,
          }
        );

        setError("");
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
          setMovements([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadMovements();

    return () => controller.abort();
  }, [
    page,
    search,
    movementType,
    productId,
    refreshKey,
  ]);

  // ==========================================
  // FILTER HANDLERS
  // ==========================================

  const handleSearch = (value) => {
    setLoading(true);
    setSearch(value);
    setPage(1);
  };

  const handleMovementFilter = (value) => {
    setLoading(true);
    setMovementType(value);
    setPage(1);
  };

  const handleProductFilter = (value) => {
    setLoading(true);
    setProductId(value);
    setPage(1);
  };

  // ==========================================
  // PAGINATION HANDLERS
  // ==========================================

  const handlePageChange = (newPage) => {
    if (
      newPage < 1 ||
      newPage > pagination.totalPages
    ) {
      return;
    }

    setLoading(true);
    setPage(newPage);
  };

  // ==========================================
  // REFRESH
  // ==========================================

  const handleRefresh = () => {
    setLoading(true);
    setRefreshKey((prev) => prev + 1);
  };

  // ==========================================
  // FORMAT DATE
  // ==========================================

  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <AdminLayout>
      <div className="container mx-auto px-4 lg:px-8 py-8 space-y-6">

        {/* PAGE HEADER */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-3xl lg:text-4xl font-primary text-[#284333]">
              Stock Movements
            </h1>

            <p className="text-sm text-[#858779] mt-2">
              Track all inventory movements and stock history.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="flex items-center justify-center gap-2 bg-[#284d3b] text-white px-5 py-3 rounded text-sm hover:bg-[#365b47] transition disabled:opacity-50"
          >
            <FiRefreshCw
              size={15}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* FILTER SECTION */}
        <div className="bg-[#fffefa] border border-[#deded3] rounded-xl p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">

            {/* SEARCH */}
            <div className="relative">
              <FiSearch
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#858779]"
              />

              <input
                type="text"
                value={search}
                onChange={(e) => handleSearch(e.target.value)}
                placeholder="Search product, note, or order..."
                className="w-full pl-10 pr-4 py-3 border border-[#deded3] rounded text-sm text-[#284333] bg-white outline-none focus:border-[#426653]"
              />
            </div>

            {/* MOVEMENT FILTER */}
            <select
              value={movementType}
              onChange={(e) => handleMovementFilter(e.target.value)}
              className="w-full px-4 py-3 border border-[#deded3] rounded text-sm text-[#284333] bg-white outline-none focus:border-[#426653]"
            >
              <option value="all">All Movements</option>
              <option value="in">Stock In</option>
              <option value="out">Stock Out</option>
              <option value="adjustment">Adjustment</option>
            </select>

            {/* PRODUCT FILTER */}
            <select
              value={productId}
              onChange={(e) => handleProductFilter(e.target.value)}
              className="w-full px-4 py-3 border border-[#deded3] rounded text-sm text-[#284333] bg-white outline-none focus:border-[#426653]"
            >
              <option value="all">All Products</option>

              {products.map((product) => (
                <option
                  key={product.id}
                  value={product.id}
                >
                  {product.name}
                </option>
              ))}
            </select>

          </div>
        </div>

        {/* RESULTS SUMMARY */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <p className="text-xs text-[#858779]">
            Showing {movements.length} of {pagination.total} stock movements
          </p>

          <p className="text-xs text-[#858779]">
            Page {pagination.page} of {pagination.totalPages || 1}
          </p>
        </div>

        {/* ERROR */}
        {error && (
          <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-lg text-sm">
            {error}
          </div>
        )}

        {/* STOCK MOVEMENTS TABLE */}
        <div className="bg-[#fffefa] border border-[#deded3] rounded-xl overflow-hidden">

          {loading ? (
            <div className="p-10 text-center">
              <FiRefreshCw
                size={22}
                className="animate-spin mx-auto text-[#426653] mb-3"
              />

              <p className="text-sm text-[#858779]">
                Loading stock movements...
              </p>
            </div>
          ) : !error && movements.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm text-[#858779]">
                No stock movements found.
              </p>

              <p className="text-xs text-[#a3a497] mt-2">
                Try changing your search or filters.
              </p>
            </div>
          ) : !error ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left whitespace-nowrap">

                <thead className="bg-[#f0f1e9] text-[#858779]">
                  <tr>
                    <th className="px-5 py-4 font-medium">Product</th>
                    <th className="px-5 py-4 font-medium">Movement</th>
                    <th className="px-5 py-4 font-medium">Quantity</th>
                    <th className="px-5 py-4 font-medium">Stock Before</th>
                    <th className="px-5 py-4 font-medium">Stock After</th>
                    <th className="px-5 py-4 font-medium">Reference</th>
                    <th className="px-5 py-4 font-medium">Date</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#deded3]">

                  {movements.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-[#faf9f4] transition-colors"
                    >
                      {/* PRODUCT */}
                      <td className="px-5 py-4 font-medium text-[#284333]">
                        {item.product_name}
                      </td>

                      {/* MOVEMENT */}
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex px-3 py-1 rounded-full text-xs font-medium ${
                            item.movement_type === "in"
                              ? "bg-green-100 text-green-700"
                              : item.movement_type === "out"
                                ? "bg-red-100 text-red-700"
                                : "bg-yellow-100 text-yellow-700"
                          }`}
                        >
                          {item.movement_type.toUpperCase()}
                        </span>
                      </td>

                      {/* QUANTITY */}
                      <td className="px-5 py-4 text-[#526354]">
                        {item.quantity}
                      </td>

                      {/* STOCK BEFORE */}
                      <td className="px-5 py-4 text-[#526354]">
                        {item.stock_before}
                      </td>

                      {/* STOCK AFTER */}
                      <td className="px-5 py-4 font-medium text-[#284333]">
                        {item.stock_after}
                      </td>

                      {/* REFERENCE */}
                      <td className="px-5 py-4 text-[#526354]">
                        {item.reference_type || "-"}{" "}
                        {item.reference_id
                          ? `#${item.reference_id}`
                          : ""}
                      </td>

                      {/* DATE */}
                      <td className="px-5 py-4 text-[#858779]">
                        {formatDate(item.created_at)}
                      </td>
                    </tr>
                  ))}

                </tbody>
              </table>
            </div>
          ) : null}

          {/* PAGINATION */}
          {!loading && !error && pagination.totalPages > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 border-t border-[#deded3]">

              <p className="text-xs text-[#858779]">
                Page {pagination.page} of {pagination.totalPages}
              </p>

              <div className="flex items-center gap-2">

                <button
                  type="button"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1}
                  className="flex items-center gap-1 px-3 py-2 border border-[#deded3] rounded text-xs text-[#284333] hover:bg-[#f0f1e9] disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  <FiChevronLeft size={14} />
                  Previous
                </button>

                <span className="px-3 py-2 text-xs text-[#284333]">
                  {page}
                </span>

                <button
                  type="button"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= pagination.totalPages}
                  className="flex items-center gap-1 px-3 py-2 border border-[#deded3] rounded text-xs text-[#284333] hover:bg-[#f0f1e9] disabled:opacity-40 disabled:cursor-not-allowed transition"
                >
                  Next
                  <FiChevronRight size={14} />
                </button>

              </div>
            </div>
          )}

        </div>

        {/* FOOTER */}
        <div className="flex flex-col sm:flex-row justify-between gap-2 pb-2">
          <p className="text-[10px] text-[#858779]">
            © 2026 Arkaz Studio
          </p>

          <p className="text-[10px] text-[#858779]">
            Inventory history · Stock Movements
          </p>
        </div>

      </div>
    </AdminLayout>
  );
}
