
import { useEffect, useState } from "react";
import AdminLayout from "../../components/admin/AdminLayout";

import {
  FiPackage,
  FiPlus,
  FiMinus,
  FiRefreshCw,
  FiCheckCircle,
  FiAlertCircle,
} from "react-icons/fi";

const API_BASE = "http://localhost:5001/api";

export default function AdminInventoryAdjustment() {
  const [products, setProducts] = useState([]);

  const [productId, setProductId] = useState("");
  const [action, setAction] = useState("in");
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // ==========================================
  // FETCH PRODUCTS
  // ==========================================

  useEffect(() => {
    const controller = new AbortController();

    const loadProducts = async () => {
      try {
        const token = localStorage.getItem("arkaz-token");

        const response = await fetch(
          `${API_BASE}/products/admin/all`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch products.");
        }

        const productList = data.products || [];

        setProducts(productList);

        if (productList.length > 0) {
          setProductId(String(productList[0].id));
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    loadProducts();

    return () => controller.abort();
  }, []);

  // ==========================================
  // SELECTED PRODUCT
  // ==========================================

  const selectedProduct = products.find(
    (product) => String(product.id) === productId
  );

  const currentStock = Number(selectedProduct?.stock || 0);
  const parsedQuantity = Number(quantity);

  const validQuantity =
    Number.isSafeInteger(parsedQuantity) && parsedQuantity > 0;

  const previewStock =
    action === "in"
      ? currentStock + parsedQuantity
      : currentStock - parsedQuantity;

  const insufficientStock =
    action === "out" &&
    validQuantity &&
    parsedQuantity > currentStock;

  // ==========================================
  // RESET FORM
  // ==========================================

  const resetForm = () => {
    setQuantity("");
    setNote("");
    setError("");
    setSuccess("");
  };

  // ==========================================
  // SUBMIT ADJUSTMENT
  // ==========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!selectedProduct) {
      setError("Please select a product.");
      return;
    }

    if (!validQuantity) {
      setError("Quantity must be a positive integer.");
      return;
    }

    if (insufficientStock) {
      setError(
        `Insufficient stock. Available: ${currentStock}, Required: ${parsedQuantity}.`
      );
      return;
    }

    if (!note.trim()) {
      setError("Please provide an adjustment reason.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to ${
        action === "in" ? "add" : "reduce"
      } ${parsedQuantity} stock for ${selectedProduct.name}?`
    );

    if (!confirmed) return;

    setSubmitting(true);

    try {
      const token = localStorage.getItem("arkaz-token");

      const response = await fetch(
        `${API_BASE}/products/${productId}/stock-adjustment`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            action,
            quantity: parsedQuantity,
            note: note.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to adjust stock.");
      }

      // Update product stock locally
      setProducts((prev) =>
        prev.map((product) =>
          String(product.id) === productId
            ? { ...product, stock: data.product.stock }
            : product
        )
      );

      setSuccess(
        `Stock adjusted successfully. ${data.adjustment.stock_before} → ${data.adjustment.stock_after}.`
      );

      setQuantity("");
      setNote("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // ==========================================
  // REFRESH PRODUCTS
  // ==========================================

  const handleRefresh = async () => {
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const token = localStorage.getItem("arkaz-token");

      const response = await fetch(
        `${API_BASE}/products/admin/all`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to refresh products.");
      }

      setProducts(data.products || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="container mx-auto px-4 lg:px-8 py-8 space-y-6">

        {/* PAGE HEADER */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="text-3xl lg:text-4xl font-primary text-[#284333]">
              Inventory Adjustment
            </h1>

            <p className="text-sm text-[#858779] mt-2">
              Manually increase or decrease product stock.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading || submitting}
            className="flex items-center justify-center gap-2 bg-[#284d3b] text-white px-5 py-3 rounded text-sm hover:bg-[#365b47] transition disabled:opacity-50"
          >
            <FiRefreshCw
              size={15}
              className={loading ? "animate-spin" : ""}
            />
            Refresh Products
          </button>
        </div>

        {/* ALERTS */}
        {error && (
          <div className="flex items-start gap-3 bg-red-50 border border-red-100 text-red-600 p-4 rounded-lg text-sm">
            <FiAlertCircle size={18} className="shrink-0 mt-0.5" />
            {error}
          </div>
        )}

        {success && (
          <div className="flex items-start gap-3 bg-green-50 border border-green-100 text-green-700 p-4 rounded-lg text-sm">
            <FiCheckCircle size={18} className="shrink-0 mt-0.5" />
            {success}
          </div>
        )}

        {/* MAIN CONTENT */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

          {/* ADJUSTMENT FORM */}
          <div className="xl:col-span-2 bg-[#fffefa] border border-[#deded3] rounded-xl p-5 lg:p-7">

            <div className="mb-6">
              <h2 className="text-xl font-primary text-[#284333]">
                Stock Adjustment
              </h2>

              <p className="text-xs text-[#858779] mt-2">
                Select a product and enter the stock adjustment details.
              </p>
            </div>

            {loading ? (
              <div className="py-12 text-center">
                <FiRefreshCw
                  size={22}
                  className="animate-spin mx-auto text-[#426653] mb-3"
                />

                <p className="text-sm text-[#858779]">
                  Loading products...
                </p>
              </div>
            ) : products.length === 0 ? (
              <div className="py-12 text-center">
                <FiPackage
                  size={30}
                  className="mx-auto text-[#a3a497] mb-3"
                />

                <p className="text-sm text-[#858779]">
                  No products available.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">

                {/* PRODUCT */}
                <div>
                  <label className="block text-sm font-medium text-[#284333] mb-2">
                    Select Product
                  </label>

                  <select
                    value={productId}
                    onChange={(e) => {
                      setProductId(e.target.value);
                      resetForm();
                    }}
                    disabled={submitting}
                    className="w-full px-4 py-3 border border-[#deded3] rounded text-sm text-[#284333] bg-white outline-none focus:border-[#426653] disabled:opacity-60"
                  >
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

                {/* CURRENT STOCK */}
                <div className="bg-[#f0f1e9] rounded-lg p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#858779]">
                      Current Stock
                    </p>

                    <p className="text-2xl font-semibold text-[#284333] mt-1">
                      {currentStock}
                    </p>
                  </div>

                  <FiPackage
                    size={28}
                    className="text-[#426653]"
                  />
                </div>

                {/* ACTION */}
                <div>
                  <label className="block text-sm font-medium text-[#284333] mb-2">
                    Adjustment Type
                  </label>

                  <div className="grid grid-cols-2 gap-3">

                    <button
                      type="button"
                      onClick={() => {
                        setAction("in");
                        setError("");
                        setSuccess("");
                      }}
                      disabled={submitting}
                      className={`flex items-center justify-center gap-2 px-4 py-4 rounded-lg border text-sm font-medium transition ${
                        action === "in"
                          ? "bg-green-50 border-green-500 text-green-700"
                          : "bg-white border-[#deded3] text-[#858779] hover:bg-[#f0f1e9]"
                      }`}
                    >
                      <FiPlus size={18} />
                      Stock In
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAction("out");
                        setError("");
                        setSuccess("");
                      }}
                      disabled={submitting}
                      className={`flex items-center justify-center gap-2 px-4 py-4 rounded-lg border text-sm font-medium transition ${
                        action === "out"
                          ? "bg-red-50 border-red-400 text-red-700"
                          : "bg-white border-[#deded3] text-[#858779] hover:bg-[#f0f1e9]"
                      }`}
                    >
                      <FiMinus size={18} />
                      Stock Out
                    </button>

                  </div>
                </div>

                {/* QUANTITY */}
                <div>
                  <label className="block text-sm font-medium text-[#284333] mb-2">
                    Quantity
                  </label>

                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    disabled={submitting}
                    placeholder="Enter quantity"
                    className="w-full px-4 py-3 border border-[#deded3] rounded text-sm text-[#284333] bg-white outline-none focus:border-[#426653] disabled:opacity-60"
                  />
                </div>

                {/* REASON */}
                <div>
                  <label className="block text-sm font-medium text-[#284333] mb-2">
                    Adjustment Reason
                  </label>

                  <textarea
                    rows="4"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    disabled={submitting}
                    placeholder="Enter the reason for this stock adjustment..."
                    className="w-full px-4 py-3 border border-[#deded3] rounded text-sm text-[#284333] bg-white outline-none focus:border-[#426653] resize-none disabled:opacity-60"
                  />
                </div>

                {/* SUBMIT */}
                <button
                  type="submit"
                  disabled={
                    submitting ||
                    !selectedProduct ||
                    !validQuantity ||
                    !note.trim() ||
                    insufficientStock
                  }
                  className="w-full flex items-center justify-center gap-2 bg-[#284d3b] text-white px-5 py-3 rounded text-sm hover:bg-[#365b47] transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <>
                      <FiRefreshCw size={16} className="animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      {action === "in" ? (
                        <FiPlus size={16} />
                      ) : (
                        <FiMinus size={16} />
                      )}
                      Confirm Stock Adjustment
                    </>
                  )}
                </button>

              </form>
            )}
          </div>

          {/* STOCK PREVIEW */}
          <div className="space-y-6">

            <div className="bg-[#fffefa] border border-[#deded3] rounded-xl p-5">
              <h2 className="text-lg font-primary text-[#284333]">
                Adjustment Summary
              </h2>

              <p className="text-xs text-[#858779] mt-2">
                Preview of your stock changes.
              </p>

              <div className="space-y-4 mt-6">

                <div>
                  <p className="text-xs text-[#858779]">
                    Selected Product
                  </p>

                  <p className="text-sm font-medium text-[#284333] mt-1">
                    {selectedProduct?.name || "-"}
                  </p>
                </div>

                <div className="border-t border-[#deded3] pt-4">
                  <p className="text-xs text-[#858779]">
                    Current Stock
                  </p>

                  <p className="text-xl font-semibold text-[#284333] mt-1">
                    {currentStock}
                  </p>
                </div>

                <div className="border-t border-[#deded3] pt-4">
                  <p className="text-xs text-[#858779]">
                    Adjustment
                  </p>

                  <p
                    className={`text-xl font-semibold mt-1 ${
                      action === "in"
                        ? "text-green-700"
                        : "text-red-600"
                    }`}
                  >
                    {action === "in" ? "+" : "-"}
                    {validQuantity ? parsedQuantity : 0}
                  </p>
                </div>

                <div className="bg-[#f0f1e9] rounded-lg p-4">
                  <p className="text-xs text-[#858779]">
                    New Stock
                  </p>

                  <p className="text-3xl font-semibold text-[#284333] mt-1">
                    {validQuantity && !insufficientStock
                      ? previewStock
                      : currentStock}
                  </p>
                </div>

                {insufficientStock && (
                  <p className="text-xs text-red-600">
                    Insufficient stock. Available: {currentStock}.
                  </p>
                )}

              </div>
            </div>

            {/* INFORMATION */}
            <div className="bg-[#f0f1e9] border border-[#deded3] rounded-xl p-5">
              <h3 className="text-sm font-medium text-[#284333]">
                Important Information
              </h3>

              <ul className="text-xs text-[#697467] space-y-3 mt-4">
                <li>
                  • Stock In increases the available product quantity.
                </li>

                <li>
                  • Stock Out reduces the available product quantity.
                </li>

                <li>
                  • Every adjustment is recorded in Stock Movements.
                </li>

                <li>
                  • Stock Out cannot exceed the available stock.
                </li>
              </ul>
            </div>

          </div>
        </div>

        {/* FOOTER */}
        <div className="flex flex-col sm:flex-row justify-between gap-2 pb-2">
          <p className="text-[10px] text-[#858779]">
            © 2026 Arkaz Studio
          </p>

          <p className="text-[10px] text-[#858779]">
            Inventory management · Stock Adjustment
          </p>
        </div>

      </div>
    </AdminLayout>
  );
}
