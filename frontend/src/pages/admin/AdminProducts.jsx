import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import AdminLayout from "../../components/admin/AdminLayout";
import { useAuth } from "../../context/useAuth";

const API_URL = "http://localhost:5001/api";

export default function AdminProducts() {
  const { token } = useAuth();

  // PRODUCT DATA
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // FILTER STATES
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");

  // FETCH PRODUCTS FROM BACKEND
  useEffect(() => {
    if (!token) return;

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
          setError(err.message || "Something went wrong.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchProducts();

    return () => {
      controller.abort();
    };
  }, [token]);

  // CATEGORY LABEL
  const getCategoryLabel = (category) => {
    const categories = {
      wear: "Wear & Carry",
      home: "Home & Living",
      gift: "Gift Card",
    };

    return categories[category] || category || "-";
  };

  // STOCK STATUS
  const getStockStatus = (stock) => {
    if (stock === 0) {
      return {
        label: "Out of stock",
        className: "bg-red-100 text-red-700",
      };
    }

    if (stock <= 8) {
      return {
        label: `${stock} in stock`,
        className: "bg-[#f7ecd5] text-[#a56a1c]",
      };
    }

    return {
      label: `${stock} in stock`,
      className: "bg-[#e8eddf] text-[#426653]",
    };
  };

  // PRODUCT STATUS
  const getProductStatus = (product) => {
    return product.is_active ? "active" : "archived";
  };

  // STATISTICS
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

  // Temporary until sales data is connected
  const totalSold = 0;

  const totalCollections = new Set(
    products.map((product) => product.category)
  ).size;

  // FILTER PRODUCTS
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const status = getProductStatus(product);
      const stock = Number(product.stock || 0);

      // TAB FILTER
      const matchTab =
        activeTab === "all" || status === activeTab;

      // SEARCH FILTER
      const matchSearch = product.name
        ?.toLowerCase()
        .includes(search.toLowerCase());

      // CATEGORY FILTER
      const matchCategory =
        selectedCategory === "all" ||
        product.category === selectedCategory;

      // STOCK FILTER
      const matchStock =
        stockFilter === "all" ||
        (stockFilter === "available" && stock > 8) ||
        (stockFilter === "low" && stock > 0 && stock <= 8) ||
        (stockFilter === "out" && stock === 0);

      return (
        matchTab &&
        matchSearch &&
        matchCategory &&
        matchStock
      );
    });
  }, [
    products,
    activeTab,
    search,
    selectedCategory,
    stockFilter,
  ]);

  // EXPORT CSV
  const exportProducts = () => {
    const headers = [
      "Product",
      "Category",
      "Price",
      "Stock",
      "Sold",
      "Status",
    ];

    const rows = filteredProducts.map((product) => [
      product.name,
      getCategoryLabel(product.category),
      product.price,
      product.stock,
      0,
      getProductStatus(product),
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

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "arkaz-products.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">

        {/* HEADER */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-4xl font-primary text-[#284333]">
              Products
            </h1>

            <p className="text-sm text-[#858779] mt-2">
              Thoughtfully made pieces. Carefully managed, leaf by leaf.
            </p>
          </div>

          <Link
            to="/admin/products/new"
            className="bg-[#284d3b] text-white px-5 py-3 rounded text-sm hover:bg-[#365b47] transition text-center"
          >
            Add product +
          </Link>
        </div>

        {/* STATISTICS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">

          <div className="bg-[#fffefa] border border-[#deded3] rounded p-5">
            <p className="text-xs text-[#858779]">
              Active products
            </p>

            <h2 className="text-3xl text-[#284333] mt-2">
              {activeProducts}
            </h2>

            <p className="text-xs text-[#426653] mt-2">
              Across {totalCollections} collections
            </p>
          </div>

          <div className="bg-[#fffefa] border border-[#deded3] rounded p-5">
            <p className="text-xs text-[#858779]">
              Available pieces
            </p>

            <h2 className="text-3xl text-[#284333] mt-2">
              {totalStock}
            </h2>

            <p className="text-xs text-[#426653] mt-2">
              Ready to reserve & order
            </p>
          </div>

          <div className="bg-[#fffefa] border border-[#deded3] rounded p-5">
            <p className="text-xs text-[#858779]">
              Low-stock products
            </p>

            <h2 className="text-3xl text-[#284333] mt-2">
              {lowStockProducts}
            </h2>

            <p className="text-xs text-[#a56a1c] mt-2">
              8 pieces or fewer
            </p>
          </div>

          <div className="bg-[#fffefa] border border-[#deded3] rounded p-5">
            <p className="text-xs text-[#858779]">
              Pieces sold
            </p>

            <h2 className="text-3xl text-[#284333] mt-2">
              {totalSold}
            </h2>

            <p className="text-xs text-[#426653] mt-2">
              Total recorded sales
            </p>
          </div>

        </div>

        {/* LOW STOCK NOTICE */}
        {lowStockProducts > 0 && (
          <div className="bg-[#f7ecd5] rounded p-4 flex items-center gap-3 text-sm text-[#66502e]">
            <span>⬡</span>

            <p>
              A little room to replenish. {lowStockProducts} products
              are running low.
            </p>
          </div>
        )}

        {/* PRODUCT TABLE */}
        <div className="bg-[#fffefa] border border-[#deded3] rounded overflow-hidden">

          {/* TABS */}
          <div className="px-5 pt-5">
            <div className="flex items-center gap-6 border-b border-[#deded3] text-sm overflow-x-auto">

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

            <input
              type="text"
              placeholder="Search product name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-[#f6f5ef] px-4 py-3 rounded text-sm w-full lg:max-w-sm outline-none focus:ring-1 focus:ring-[#426653]"
            />

            <div className="flex flex-wrap gap-2">

              {/* CATEGORY FILTER */}
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="border border-[#deded3] rounded px-3 py-2 text-sm bg-white outline-none"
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
                className="border border-[#deded3] rounded px-3 py-2 text-sm bg-white outline-none"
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
                className="border border-[#deded3] rounded px-4 py-2 text-sm hover:bg-[#f6f5ef] transition"
              >
                Export ↓
              </button>

            </div>
          </div>

          {/* TABLE */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left whitespace-nowrap">

              <thead className="bg-[#f0f1e9] text-[#858779] text-xs">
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

                {/* AUTHENTICATION REQUIRED */}
                {!token && (
                  <tr>
                    <td
                      colSpan="7"
                      className="text-center py-12 text-red-600"
                    >
                      Authentication required. Please log in again.
                    </td>
                  </tr>
                )}

                {/* LOADING */}
                {token && loading && (
                  <tr>
                    <td
                      colSpan="7"
                      className="text-center py-12 text-[#858779]"
                    >
                      Loading products...
                    </td>
                  </tr>
                )}

                {/* ERROR */}
                {token && !loading && error && (
                  <tr>
                    <td
                      colSpan="7"
                      className="text-center py-12 text-red-600"
                    >
                      {error}
                    </td>
                  </tr>
                )}

                {/* PRODUCT LIST */}
                {token && !loading && !error &&
                  filteredProducts.map((product) => {
                    const stockStatus = getStockStatus(
                      Number(product.stock || 0)
                    );

                    const status = getProductStatus(product);

                    return (
                      <tr
                        key={product.id}
                        className="border-b border-[#deded3] hover:bg-[#faf9f4] transition"
                      >

                        {/* PRODUCT */}
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">

                            {product.image_url ? (
                              <img
                                src={product.image_url}
                                alt={product.name}
                                className="w-12 h-12 object-cover rounded"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded bg-[#edf0e7] flex items-center justify-center text-xs text-[#858779]">
                                No image
                              </div>
                            )}

                            <div>
                              <p className="font-medium text-[#284333]">
                                {product.name}
                              </p>

                              <p className="text-xs text-[#858779] mt-1">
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
                            className={`px-2 py-1 rounded text-xs ${stockStatus.className}`}
                          >
                            {stockStatus.label}
                          </span>
                        </td>

                        {/* SOLD */}
                        <td className="px-5 py-3 text-[#526354]">
                          0
                        </td>

                        {/* STATUS */}
                        <td className="px-5 py-3">
                          <span
                            className={`px-2 py-1 rounded text-xs ${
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
                          <Link
                            to={`/admin/products/edit/${product.id}`}
                            title="Edit product"
                            className="text-[#426653] hover:text-[#284333] font-medium"
                          >
                            Edit
                          </Link>
                        </td>

                      </tr>
                    );
                  })}

                {/* EMPTY STATE */}
                {token &&
                  !loading &&
                  !error &&
                  filteredProducts.length === 0 && (
                    <tr>
                      <td
                        colSpan="7"
                        className="text-center py-12 text-[#858779]"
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
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">

          <div className="bg-[#fffefa] border border-[#deded3] rounded p-5">

            <div className="flex justify-between items-center mb-5">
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
                  <div className="flex justify-between items-center gap-3">
                    <p className="text-sm text-[#284333]">
                      {product.name}
                    </p>

                    <span className="bg-[#f7ecd5] text-[#a56a1c] px-2 py-1 rounded text-xs">
                      {product.stock} available
                    </span>
                  </div>

                  <p className="text-xs text-[#858779] mt-2">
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
          <div className="bg-[#fffefa] border border-[#deded3] rounded p-5">

            <h2 className="font-semibold text-[#284333] mb-5">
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
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-[#526354]">
                      {category.label}
                    </span>

                    <span className="text-[#284333] font-medium">
                      {count} products
                    </span>
                  </div>

                  <div className="w-full h-2 bg-[#edf0e7] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#426653] rounded-full"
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

      </div>
    </AdminLayout>
  );
}