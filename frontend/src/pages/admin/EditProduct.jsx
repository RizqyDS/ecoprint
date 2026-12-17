import { useEffect, useRef, useState } from "react";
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
const MAX_IMAGES = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const initialForm = {
  name: "",
  description: "",
  category: "",
  price: "",
  stock: "",
  material: "",
  is_featured: false,
};

export default function EditProduct() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();

  const fileInputRef = useRef(null);
  const previewUrlsRef = useRef([]);

  const [formData, setFormData] = useState(initialForm);
  const [existingImages, setExistingImages] = useState([]);
  const [newImages, setNewImages] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Clean up preview URLs when component unmounts
  useEffect(() => {
    return () => {
      previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  // Fetch product data
  useEffect(() => {
    if (!token) return;

    const controller = new AbortController();

    const fetchProduct = async () => {
      try {
        const response = await fetch(`${API_URL}/products/admin/all`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        });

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

        let gallery = product.image_gallery || [];

        if (typeof gallery === "string") {
          try {
            gallery = JSON.parse(gallery);
          } catch {
            gallery = [];
          }
        }

        if (!Array.isArray(gallery)) {
          gallery = [];
        }

        // Fallback for products with an older single image
        if (gallery.length === 0 && product.image_url) {
          gallery = [
            {
              url: product.image_url,
              public_id: product.image_public_id || null,
            },
          ];
        }

        setExistingImages(gallery);

        setFormData({
          name: product.name || "",
          description: product.description || "",
          category: product.category || "",
          price: product.price ?? "",
          stock: product.stock ?? "",
          material: product.material || "",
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

  // Select new images
  const handleImageChange = (e) => {
    const selectedFiles = Array.from(e.target.files || []);

    if (selectedFiles.length === 0) return;

    setError("");

    const availableSlots = MAX_IMAGES - existingImages.length - newImages.length;

    if (selectedFiles.length > availableSlots) {
      setError(
        `You can only upload ${MAX_IMAGES} images in total. You can add ${availableSlots} more.`
      );
      e.target.value = "";
      return;
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    for (const file of selectedFiles) {
      if (!allowedTypes.includes(file.type)) {
        setError("Only JPG, PNG, and WEBP images are allowed.");
        e.target.value = "";
        return;
      }

      if (file.size > MAX_FILE_SIZE) {
        setError("Each image must be smaller than 5 MB.");
        e.target.value = "";
        return;
      }
    }

    const imagesWithPreview = selectedFiles.map((file) => {
      const preview = URL.createObjectURL(file);
      previewUrlsRef.current.push(preview);

      return {
        file,
        preview,
      };
    });

    setNewImages((prev) => [...prev, ...imagesWithPreview]);

    e.target.value = "";
  };

  // Remove an existing image
  const handleRemoveExistingImage = (index) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== index));
  };

  // Remove a newly selected image
  const handleRemoveNewImage = (index) => {
    setNewImages((prev) => {
      const imageToRemove = prev[index];

      if (imageToRemove) {
        URL.revokeObjectURL(imageToRemove.preview);
        previewUrlsRef.current = previewUrlsRef.current.filter(
          (url) => url !== imageToRemove.preview
        );
      }

      return prev.filter((_, i) => i !== index);
    });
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

    if (existingImages.length + newImages.length > MAX_IMAGES) {
      setError("A product can have a maximum of 5 images.");
      return;
    }

    const payload = new FormData();

    payload.append("name", formData.name.trim());
    payload.append("description", formData.description.trim());
    payload.append("category", formData.category);
    payload.append("price", String(Number(formData.price)));
    payload.append("stock", String(Number(formData.stock)));
    payload.append("material", formData.material.trim());
    payload.append("is_featured", String(formData.is_featured));

    // Send the IDs of existing images that should be kept
    payload.append(
      "existing_images",
      JSON.stringify(
        existingImages
          .map((image) => image.public_id)
          .filter(Boolean)
      )
    );

    // Append new images
    newImages.forEach((image) => {
      payload.append("images", image.file);
    });

    setSaving(true);

    try {
      const response = await fetch(`${API_URL}/products/${id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: payload,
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

  const totalImages = existingImages.length + newImages.length;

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

              {/* Product Images */}
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <label className={labelClass}>
                    Product Images
                  </label>

                  <span className="text-xs text-[#858779]">
                    {totalImages}/{MAX_IMAGES} images
                  </span>
                </div>

                {/* Existing Images */}
                {existingImages.length > 0 && (
                  <div className="mb-5">
                    <p className="mb-3 text-xs font-medium text-[#858779]">
                      Current Images
                    </p>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                      {existingImages.map((image, index) => (
                        <div
                          key={image.public_id || image.url || index}
                          className="group relative overflow-hidden rounded-lg border border-[#deded3] bg-[#f8f8f4]"
                        >
                          <img
                            src={image.url}
                            alt={`Product ${index + 1}`}
                            className="aspect-square w-full object-cover"
                          />

                          <button
                            type="button"
                            onClick={() => handleRemoveExistingImage(index)}
                            className="absolute right-2 top-2 rounded-md bg-red-600 px-2 py-1 text-xs font-medium text-white opacity-100 transition hover:bg-red-700 sm:opacity-0 sm:group-hover:opacity-100"
                          >
                            Remove
                          </button>

                          <span className="absolute bottom-2 left-2 rounded bg-black/60 px-2 py-1 text-[10px] text-white">
                            Current
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* New Image Previews */}
                {newImages.length > 0 && (
                  <div className="mb-5">
                    <p className="mb-3 text-xs font-medium text-[#858779]">
                      New Images
                    </p>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
                      {newImages.map((image, index) => (
                        <div
                          key={image.preview}
                          className="group relative overflow-hidden rounded-lg border border-[#deded3] bg-[#f8f8f4]"
                        >
                          <img
                            src={image.preview}
                            alt={`New product ${index + 1}`}
                            className="aspect-square w-full object-cover"
                          />

                          <button
                            type="button"
                            onClick={() => handleRemoveNewImage(index)}
                            className="absolute right-2 top-2 rounded-md bg-red-600 px-2 py-1 text-xs font-medium text-white opacity-100 transition hover:bg-red-700 sm:opacity-0 sm:group-hover:opacity-100"
                          >
                            Remove
                          </button>

                          <span className="absolute bottom-2 left-2 rounded bg-[#284d3b] px-2 py-1 text-[10px] text-white">
                            New
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Upload Button */}
                {totalImages < MAX_IMAGES && (
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={handleImageChange}
                      className="hidden"
                    />

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex w-full flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#deded3] bg-[#fafbf8] px-4 py-8 text-center transition hover:border-[#284d3b] hover:bg-[#f5f7f2]"
                    >
                      <FiImage size={25} className="mb-2 text-[#858779]" />

                      <span className="text-sm font-medium text-[#284333]">
                        Add Product Images
                      </span>

                      <span className="mt-1 text-xs text-[#858779]">
                        JPG, PNG, or WEBP. Maximum 5 MB per image.
                      </span>

                      <span className="mt-1 text-xs text-[#858779]">
                        You can add {MAX_IMAGES - totalImages} more image(s).
                      </span>
                    </button>
                  </div>
                )}

                {totalImages === 0 && (
                  <p className="mt-3 text-xs text-[#858779]">
                    No product images selected.
                  </p>
                )}
              </div>

              {/* Featured Product */}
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
