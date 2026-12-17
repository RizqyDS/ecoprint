
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiArrowLeft,
  FiSave,
  FiStar,
  FiPackage,
  FiInfo,
  FiUploadCloud,
  FiX,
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
  is_featured: false,
};

const MAX_IMAGES = 5;
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

export default function AddProduct() {
  const navigate = useNavigate();
  const { token } = useAuth();

  const [formData, setFormData] = useState(initialForm);
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      images.forEach((image) => URL.revokeObjectURL(image.preview));
    };
  }, [images]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleImageChange = (e) => {
    const selectedFiles = Array.from(e.target.files || []);

    // Reset input so the same file can be selected again.
    e.target.value = "";

    if (images.length + selectedFiles.length > MAX_IMAGES) {
      setError("You can upload a maximum of 5 product images.");
      return;
    }

    const newImages = [];

    for (const file of selectedFiles) {
      if (!allowedTypes.includes(file.type)) {
        setError("Only JPG, PNG, and WEBP images are allowed.");
        return;
      }

      if (file.size > MAX_FILE_SIZE) {
        setError("Each image must be smaller than 5 MB.");
        return;
      }

      newImages.push({
        file,
        preview: URL.createObjectURL(file),
      });
    }

    setError("");
    setImages((prev) => [...prev, ...newImages]);
  };

  const removeImage = (index) => {
    setImages((prev) => {
      const updatedImages = [...prev];

      URL.revokeObjectURL(updatedImages[index].preview);
      updatedImages.splice(index, 1);

      return updatedImages;
    });
  };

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

    if (images.length === 0) {
      setError("Please upload at least one product image.");
      return;
    }

    setLoading(true);

    try {
      const payload = new FormData();

      payload.append("name", formData.name.trim());
      payload.append("description", formData.description.trim());
      payload.append("category", formData.category);
      payload.append("price", Number(formData.price));
      payload.append("stock", Number(formData.stock));
      payload.append("material", formData.material.trim());
      payload.append("is_featured", formData.is_featured);

      images.forEach((image) => {
        payload.append("images", image.file);
      });

      const response = await fetch(`${API_URL}/products`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: payload,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to create product.");
      }

      navigate("/admin/products", {
        state: {
          successMessage: "Product added successfully!",
        },
      });
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-[#deded3] bg-white px-4 py-3 text-sm text-[#284333] outline-none transition focus:border-[#284d3b] focus:ring-2 focus:ring-[#284d3b]/10";

  const labelClass =
    "mb-2 block text-sm font-medium text-[#284333]";

  return (
    <AdminLayout>
      <div className="container mx-auto max-w-5xl space-y-6 pb-10 px-4 lg:px-8">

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
              Add New Product
            </h1>

            <p className="mt-1 text-sm text-[#858779]">
              Add a new botanical product to your Arkaz collection.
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
                Provide the essential information about your product.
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
                  placeholder="e.g. Eucalyptus Silk Scarf"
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
                  Set the product price and available stock.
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
                Add material information and product imagery.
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
                <div className="mb-2 flex items-center justify-between">
                  <label className={labelClass}>
                    Product Images <span className="text-red-500">*</span>
                  </label>

                  <span className="text-xs text-[#858779]">
                    {images.length}/{MAX_IMAGES} images
                  </span>
                </div>

                <label
                  htmlFor="product-images"
                  className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#deded3] bg-[#fafbf8] px-5 py-8 text-center transition hover:border-[#284d3b] hover:bg-[#f5f7f2] ${
                    images.length >= MAX_IMAGES
                      ? "pointer-events-none opacity-50"
                      : ""
                  }`}
                >
                  <FiUploadCloud size={30} className="mb-3 text-[#284d3b]" />

                  <span className="text-sm font-medium text-[#284333]">
                    Click to upload product images
                  </span>

                  <span className="mt-1 text-xs text-[#858779]">
                    JPG, PNG or WEBP · Maximum 5 MB per image
                  </span>

                  <input
                    id="product-images"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handleImageChange}
                    disabled={images.length >= MAX_IMAGES}
                    className="hidden"
                  />
                </label>

                {/* Image Preview */}
                {images.length > 0 && (
                  <div className="mt-5">
                    <p className="mb-3 text-sm font-medium text-[#284333]">
                      Image Preview
                    </p>

                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
                      {images.map((image, index) => (
                        <div
                          key={image.preview}
                          className="group relative"
                        >
                          <img
                            src={image.preview}
                            alt={`Product preview ${index + 1}`}
                            className="aspect-square w-full rounded-lg border border-[#deded3] bg-[#f8f8f4] object-cover"
                          />

                          <button
                            type="button"
                            onClick={() => removeImage(index)}
                            className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-white text-red-500 shadow transition hover:bg-red-50"
                            aria-label={`Remove image ${index + 1}`}
                          >
                            <FiX size={16} />
                          </button>

                          <span className="mt-2 block truncate text-xs text-[#858779]">
                            Image {index + 1}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <p className="mt-3 text-xs text-[#858779]">
                  You can upload up to 5 images for each product.
                </p>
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
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#284d3b] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#1f3d2e] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FiSave size={17} />
              {loading ? "Saving Product..." : "Save Product"}
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
}
