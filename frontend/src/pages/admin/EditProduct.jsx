import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  FiArrowLeft,
  FiImage,
  FiSave,
  FiStar,
  FiPackage,
  FiInfo,
} from "react-icons/fi";

import AdminLayout from "../../components/admin/AdminLayout";
import { useAuth } from "../../context/useAuth";

const API_URL = "http://localhost:5001/api";

const initialForm = {
  name: "",
  description: "",
  category: "",
  price: "",
  stock: "",
  material: "",
  image_url: "",
  is_featured: false,
};

export default function EditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();

  const [formData, setFormData] = useState(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Fetch product data
  useEffect(() => {
    if (!token) return;

    const controller = new AbortController();

    const fetchProduct = async () => {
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
          throw new Error(data.message || "Failed to fetch products.");
        }

        const product = (data.products || []).find(
          (item) => String(item.id) === String(id)
        );

        if (!product) {
          throw new Error("Product not found.");
        }

        setFormData({
          name: product.name || "",
          description: product.description || "",
          category: product.category || "",
          price: product.price ?? "",
          stock: product.stock ?? "",
          material: product.material || "",
          image_url: product.image_url || "",
          is_featured: product.is_featured || false,
        });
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

    fetchProduct();

    return () => controller.abort();
  }, [id, token]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  // Update product
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!token) {
      setError("Your session has expired. Please log in again.");
      return;
    }

    if (Number(formData.price) < 0 || Number(formData.stock) < 0) {
      setError("Price and stock cannot be negative.");
      return;
    }

    if (!Number.isInteger(Number(formData.stock))) {
      setError("Stock must be a whole number.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`${API_URL}/products/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: formData.name.trim(),
          description: formData.description.trim(),
          category: formData.category,
          price: Number(formData.price),
          stock: Number(formData.stock),
          material: formData.material.trim(),
          image_url: formData.image_url.trim(),
          is_featured: formData.is_featured,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update product.");
      }

      navigate("/admin/products", {
        state: {
          successMessage: "Product updated successfully!",
        },
      });
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-[#deded3] bg-white px-4 py-3 text-sm text-[#284333] outline-none transition focus:border-[#284d3b] focus:ring-2 focus:ring-[#284d3b]/10";

  const labelClass =
    "mb-2 block text-sm font-medium text-[#284333]";

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex min-h-[400px] items-center justify-center">
          <p className="text-sm text-[#858779]">
            Loading product information...
          </p>
        </div>
      </AdminLayout>
    );
  }

  if (error && !formData.name) {
    return (
      <AdminLayout>
        <div className="mx-auto max-w-5xl py-10">
          <Link
            to="/admin/products"
            className="mb-5 inline-flex items-center gap-2 text-sm text-[#858779] hover:text-[#284333]"
          >
            <FiArrowLeft size={16} />
            Back to Products
          </Link>

          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            {error}
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="mx-auto max-w-5xl space-y-6 pb-10">
        {/* Header */}
        <div>
          <Link
            to="/admin/products"
            className="mb-5 inline-flex items-center gap-2 text-sm text-[#858779] transition hover:text-[#284333]"
          >
            <FiArrowLeft size={16} />
            Back to Products
          </Link>

          <div>
            <h1 className="text-2xl font-semibold text-[#284333]">
              Edit Product
            </h1>
            <p className="mt-1 text-sm text-[#858779]">
              Update your product information and inventory.
            </p>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <FiInfo className="mt-0.5 shrink-0" size={17} />
            <p>{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <section className="rounded-xl border border-[#deded3] bg-white p-5 sm:p-7">
            <div className="mb-6">
              <h2 className="text-base font-semibold text-[#284333]">
                Basic Information
              </h2>
              <p className="mt-1 text-sm text-[#858779]">
                Update the essential information about your product.
              </p>
            </div>

            <div className="space-y-5">
              <div>
                <label htmlFor="name" className={labelClass}>
                  Product Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Product name"
                  className={inputClass}
                  required
                  maxLength={255}
                />
              </div>

              <div>
                <label htmlFor="description" className={labelClass}>
                  Product Description
                </label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Describe your product..."
                  rows={5}
                  className={`${inputClass} resize-y`}
                />
              </div>

              <div>
                <label htmlFor="category" className={labelClass}>
                  Category <span className="text-red-500">*</span>
                </label>
                <select
                  id="category"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className={inputClass}
                  required
                >
                  <option value="">Select a category</option>
                  <option value="wear">Wear & Carry</option>
                  <option value="home">Home & Living</option>
                  <option value="gift">Gift Card</option>
                </select>
              </div>
            </div>
          </section>

          {/* Pricing & Inventory */}
          <section className="rounded-xl border border-[#deded3] bg-white p-5 sm:p-7">
            <div className="mb-6 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#eef2eb] text-[#284333]">
                <FiPackage size={19} />
              </div>

              <div>
                <h2 className="text-base font-semibold text-[#284333]">
                  Pricing & Inventory
                </h2>
                <p className="mt-1 text-sm text-[#858779]">
                  Manage product price and available stock.
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="price" className={labelClass}>
                  Price (USD) <span className="text-red-500">*</span>
                </label>
                <input
                  id="price"
                  name="price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.price}
                  onChange={handleChange}
                  placeholder="68.00"
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label htmlFor="stock" className={labelClass}>
                  Stock Quantity <span className="text-red-500">*</span>
                </label>
                <input
                  id="stock"
                  name="stock"
                  type="number"
                  min="0"
                  step="1"
                  value={formData.stock}
                  onChange={handleChange}
                  placeholder="25"
                  className={inputClass}
                  required
                />
              </div>
            </div>
          </section>

          {/* Product Details */}
          <section className="rounded-xl border border-[#deded3] bg-white p-5 sm:p-7">
            <div className="mb-6">
              <h2 className="text-base font-semibold text-[#284333]">
                Product Details
              </h2>
              <p className="mt-1 text-sm text-[#858779]">
                Update material information and product imagery.
              </p>
            </div>

            <div className="space-y-5">
              <div>
                <label htmlFor="material" className={labelClass}>
                  Material
                </label>
                <input
                  id="material"
                  name="material"
                  type="text"
                  value={formData.material}
                  onChange={handleChange}
                  placeholder="e.g. Silk, Linen, Organic Cotton"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="image_url" className={labelClass}>
                  Image URL
                </label>

                <div className="relative">
                  <FiImage
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-[#858779]"
                    size={18}
                  />
                  <input
                    id="image_url"
                    name="image_url"
                    type="url"
                    value={formData.image_url}
                    onChange={handleChange}
                    placeholder="https://example.com/product-image.jpg"
                    className={`${inputClass} pl-11`}
                  />
                </div>

                {formData.image_url && (
                  <div className="mt-4">
                    <p className="mb-2 text-xs font-medium text-[#858779]">
                      Image Preview
                    </p>
                    <img
                      src={formData.image_url}
                      alt="Product preview"
                      className="h-40 w-40 rounded-lg border border-[#deded3] bg-[#f8f8f4] object-cover"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                      onLoad={(e) => {
                        e.currentTarget.style.display = "block";
                      }}
                    />
                  </div>
                )}
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#deded3] p-4 transition hover:bg-[#fafbf8]">
                <input
                  type="checkbox"
                  name="is_featured"
                  checked={formData.is_featured}
                  onChange={handleChange}
                  className="mt-1 h-4 w-4 accent-[#284d3b]"
                />

                <span>
                  <span className="flex items-center gap-2 text-sm font-medium text-[#284333]">
                    <FiStar size={16} />
                    Featured Product
                  </span>
                  <span className="mt-1 block text-xs text-[#858779]">
                    Highlight this product in your featured collection.
                  </span>
                </span>
              </label>
            </div>
          </section>

          {/* Actions */}
          <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
            <Link
              to="/admin/products"
              className="rounded-lg border border-[#deded3] px-6 py-3 text-center text-sm font-medium text-[#284333] transition hover:bg-[#f7f8f4]"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#284d3b] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#1f3d2e] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FiSave size={17} />
              {saving ? "Saving Changes..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
}