import { useCallback, useEffect, useState } from "react";
import {
  FiPackage,
  FiLayers,
  FiAlertTriangle,
  FiXCircle,
  FiRefreshCw,
  FiArrowDownCircle,
  FiArrowUpCircle,
  FiSliders,
} from "react-icons/fi";

import AdminLayout from "../../components/admin/AdminLayout";

const API_BASE = "http://localhost:5001/api";

const formatDate = (date) => {
  if (!date) return "-";

  return new Date(date).toLocaleString("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const formatNumber = (value) =>
  new Intl.NumberFormat("id-ID").format(Number(value || 0));

const getMovementLabel = (type) => {
  if (type === "in") return "Stock In";
  if (type === "out") return "Stock Out";
  return "Adjustment";
};

export default function AdminInventoryOverview() {
  const [data, setData] = useState({
    summary: {
      total_products: 0,
      total_stock: 0,
      low_stock: 0,
      out_of_stock: 0,
    },
    products: [],
    recent_movements: [],
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchInventoryOverview = useCallback(async () => {
    try {
      setError("");

      const token = localStorage.getItem("arkaz-token");

      const response = await fetch(
        `${API_BASE}/products/admin/inventory-overview`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to fetch inventory overview.",
        );
      }

      setData(result);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchInventoryOverview();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchInventoryOverview]);

  const summaryCards = [
    {
      label: "Total Products",
      value: data.summary.total_products,
      icon: FiPackage,
      description: "Active products",
    },
    {
      label: "Total Stock",
      value: data.summary.total_stock,
      icon: FiLayers,
      description: "Units available",
    },
    {
      label: "Low Stock",
      value: data.summary.low_stock,
      icon: FiAlertTriangle,
      description: "Stock 1–5 units",
    },
    {
      label: "Out of Stock",
      value: data.summary.out_of_stock,
      icon: FiXCircle,
      description: "Stock unavailable",
    },
  ];

  return (
    <AdminLayout>
      <div className="min-h-screen bg-[#fffefa] px-4 py-6 lg:px-8">
        {/* HEADER */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-semibold text-[#284333]">
              Inventory Overview
            </h1>
            <p className="mt-1 text-sm text-[#858779]">
              Monitor your product stock and inventory movements.
            </p>
          </div>

          <button
            onClick={fetchInventoryOverview}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#deded3] px-4 py-2.5 text-sm font-medium text-[#284333] transition hover:bg-[#f4f4ee] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <FiRefreshCw className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {/* ERROR */}
        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* SUMMARY CARDS */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((card) => {
            const Icon = card.icon;

            return (
              <div
                key={card.label}
                className="rounded-xl border border-[#deded3] bg-white p-5"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-[#858779]">{card.label}</p>
                  <div className="rounded-lg bg-[#eef1eb] p-2.5 text-[#365b47]">
                    <Icon size={20} />
                  </div>
                </div>

                <p className="mt-4 text-3xl font-semibold text-[#284333]">
                  {loading ? "—" : formatNumber(card.value)}
                </p>

                <p className="mt-1 text-xs text-[#858779]">
                  {card.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* PRODUCT STOCK TABLE */}
        <section className="mb-8 overflow-hidden rounded-xl border border-[#deded3] bg-white">
          <div className="border-b border-[#deded3] px-5 py-4">
            <h2 className="font-semibold text-[#284333]">Product Stock</h2>
            <p className="mt-1 text-sm text-[#858779]">
              Current stock availability for active products.
            </p>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-[#858779]">
              Loading products...
            </div>
          ) : data.products.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#858779]">
              No products found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-[#f7f7f2] text-xs uppercase text-[#858779]">
                  <tr>
                    <th className="px-5 py-3 font-medium">Product</th>
                    <th className="px-5 py-3 font-medium">Category</th>
                    <th className="px-5 py-3 font-medium">Stock</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#eeeeE7]">
                  {data.products.map((product) => (
                    <tr key={product.id} className="hover:bg-[#fafaf7]">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {product.image_url ? (
                            <img
                              src={product.image_url}
                              alt={product.name}
                              className="h-11 w-11 rounded-lg border border-[#deded3] object-cover"
                            />
                          ) : (
                            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#eef1eb] text-[#365b47]">
                              <FiPackage size={20} />
                            </div>
                          )}

                          <span className="font-medium text-[#284333]">
                            {product.name}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4 capitalize text-[#858779]">
                        {product.category || "-"}
                      </td>

                      <td className="px-5 py-4 font-semibold text-[#284333]">
                        {formatNumber(product.stock)}
                      </td>

                      <td className="px-5 py-4">
                        {product.stock_status === "out_of_stock" ? (
                          <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700">
                            Out of Stock
                          </span>
                        ) : product.stock_status === "low_stock" ? (
                          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                            Low Stock
                          </span>
                        ) : (
                          <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-medium text-green-700">
                            In Stock
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* RECENT STOCK MOVEMENTS */}
        <section className="overflow-hidden rounded-xl border border-[#deded3] bg-white">
          <div className="border-b border-[#deded3] px-5 py-4">
            <h2 className="font-semibold text-[#284333]">
              Recent Stock Movements
            </h2>
            <p className="mt-1 text-sm text-[#858779]">
              Latest inventory activity.
            </p>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-[#858779]">
              Loading movements...
            </div>
          ) : data.recent_movements.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#858779]">
              No stock movements found.
            </div>
          ) : (
            <div className="divide-y divide-[#eeeeE7]">
              {data.recent_movements.map((movement) => (
                <div
                  key={movement.id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-1 rounded-lg bg-[#eef1eb] p-2.5 text-[#365b47]">
                      {movement.movement_type === "in" ? (
                        <FiArrowDownCircle size={19} />
                      ) : movement.movement_type === "out" ? (
                        <FiArrowUpCircle size={19} />
                      ) : (
                        <FiSliders size={19} />
                      )}
                    </div>

                    <div>
                      <p className="font-medium text-[#284333]">
                        {movement.product_name}
                      </p>

                      <p className="mt-1 text-xs text-[#858779]">
                        {getMovementLabel(movement.movement_type)}
                        {movement.note ? ` · ${movement.note}` : ""}
                      </p>

                      <p className="mt-1 text-xs text-[#858779]">
                        {formatDate(movement.created_at)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-5 pl-12 sm:pl-0">
                    <div className="text-right">
                      <p className="text-xs text-[#858779]">Stock Change</p>
                      <p className="font-semibold text-[#284333]">
                        {movement.movement_type === "in"
                          ? "+"
                          : movement.movement_type === "out"
                            ? "-"
                            : ""}
                        {formatNumber(movement.quantity)}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-xs text-[#858779]">Stock After</p>
                      <p className="font-semibold text-[#284333]">
                        {formatNumber(movement.stock_after)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}
