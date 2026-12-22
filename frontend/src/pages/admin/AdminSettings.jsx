import { useCallback, useEffect, useRef, useState } from "react";
import {
  FiSave,
  FiHome,
  FiMail,
  FiMapPin,
  FiInstagram,
  FiUpload,
  FiImage,
  FiX,
} from "react-icons/fi";

import AdminLayout from "../../components/admin/AdminLayout";

const API_BASE = "http://localhost:5001/api";

const initialSettings = {
  store_name: "Arkaz Studio",
  description: "",
  email: "",
  phone: "",
  whatsapp: "",
  address: "",
  city: "",
  province: "",
  postal_code: "",
  instagram: "",
  website: "",
  logo_url: "",
  logo_public_id: "",
};

export default function AdminSettings() {
  const [settings, setSettings] = useState(initialSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const [selectedLogo, setSelectedLogo] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fileInputRef = useRef(null);

  const fetchSettings = useCallback(async () => {
    try {
      setError("");

      const token = localStorage.getItem("arkaz-token");

      const response = await fetch(`${API_BASE}/settings`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to fetch settings.");
      }

      setSettings({
        ...initialSettings,
        ...result.settings,
      });
    } catch (err) {
      setError(err.message || "Failed to load settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSettings();
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchSettings]);

  // CLEANUP LOGO PREVIEW
  useEffect(() => {
    return () => {
      if (logoPreview) {
        URL.revokeObjectURL(logoPreview);
      }
    };
  }, [logoPreview]);

  // HANDLE LOGO SELECTION
  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    setError("");
    setSuccess("");

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Only JPG, PNG, and WEBP images are allowed.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Logo image must not exceed 5 MB.");
      e.target.value = "";
      return;
    }

    setSelectedLogo(file);
    setLogoPreview(URL.createObjectURL(file));
  };

  // REMOVE SELECTED LOGO PREVIEW
  const handleRemoveSelectedLogo = () => {
    setSelectedLogo(null);
    setLogoPreview("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // UPLOAD LOGO TO CLOUDINARY
  const handleUploadLogo = async () => {
    if (!selectedLogo) {
      setError("Please select a logo image first.");
      return;
    }

    try {
      setUploadingLogo(true);
      setError("");
      setSuccess("");

      const token = localStorage.getItem("arkaz-token");

      const formData = new FormData();
      formData.append("logo", selectedLogo);

      const response = await fetch(`${API_BASE}/settings/logo`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to upload logo.");
      }

      setSettings((prev) => ({
        ...prev,
        ...result.settings,
      }));

      setSelectedLogo(null);
      setLogoPreview("");

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      setSuccess("Store logo uploaded successfully.");
    } catch (err) {
      setError(err.message || "Failed to upload logo.");
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setSettings((prev) => ({
      ...prev,
      [name]: value,
    }));

    setSuccess("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const token = localStorage.getItem("arkaz-token");

      const response = await fetch(`${API_BASE}/settings`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(settings),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to save settings.");
      }

      setSettings({
        ...initialSettings,
        ...result.settings,
      });

      setSuccess("Store settings saved successfully.");
    } catch (err) {
      setError(err.message || "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  };

  const sections = [
    {
      title: "Store Profile",
      description: "Manage your store identity and description.",
      icon: FiHome,
      fields: [
        {
          name: "store_name",
          label: "Store Name",
          placeholder: "Arkaz Studio",
        },
        {
          name: "description",
          label: "Store Description",
          placeholder: "Tell customers about your store...",
          textarea: true,
        },
      ],
    },
    {
      title: "Contact Information",
      description: "How customers can reach your business.",
      icon: FiMail,
      fields: [
        {
          name: "email",
          label: "Email Address",
          placeholder: "hello@example.com",
          type: "email",
        },
        {
          name: "phone",
          label: "Phone Number",
          placeholder: "+62 812 xxxx xxxx",
        },
        {
          name: "whatsapp",
          label: "WhatsApp Number",
          placeholder: "+62 812 xxxx xxxx",
        },
      ],
    },
    {
      title: "Store Address",
      description: "Your business location and address.",
      icon: FiMapPin,
      fields: [
        {
          name: "address",
          label: "Street Address",
          placeholder: "Enter your street address",
          textarea: true,
        },
        {
          name: "city",
          label: "City / Regency",
          placeholder: "Enter city or regency",
        },
        {
          name: "province",
          label: "Province",
          placeholder: "Enter province",
        },
        {
          name: "postal_code",
          label: "Postal Code",
          placeholder: "Postal code",
        },
      ],
    },
    {
      title: "Social Media",
      description: "Connect your store's online presence.",
      icon: FiInstagram,
      fields: [
        {
          name: "instagram",
          label: "Instagram URL",
          placeholder: "https://instagram.com/yourstore",
        },
        {
          name: "website",
          label: "Website URL",
          placeholder: "https://yourstore.com",
        },
      ],
    },
  ];

  return (
    <AdminLayout>
      <div className="min-h-screen bg-[#fffefa] px-4 py-6 lg:px-8">

        {/* HEADER */}
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-[#284333]">
            Settings
          </h1>
          <p className="mt-1 text-sm text-[#858779]">
            Manage your store information and business preferences.
          </p>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-[#deded3] bg-white p-8 text-center text-sm text-[#858779]">
            Loading store settings...
          </div>
        ) : (
          <>
            {/* STORE LOGO */}
            <section className="mb-6 overflow-hidden rounded-xl border border-[#deded3] bg-white">

              <div className="flex items-center gap-3 border-b border-[#deded3] px-5 py-4">
                <div className="rounded-lg bg-[#eef1eb] p-2.5 text-[#365b47]">
                  <FiImage size={20} />
                </div>

                <div>
                  <h2 className="font-semibold text-[#284333]">
                    Store Logo
                  </h2>
                  <p className="mt-1 text-xs text-[#858779]">
                    Upload your store logo for branding.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-6 p-5 sm:flex-row sm:items-center">

                {/* LOGO PREVIEW */}
                <div className="flex h-36 w-36 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-[#deded3] bg-[#fffefa] p-3">

                  {logoPreview || settings.logo_url ? (
                    <img
                      src={logoPreview || settings.logo_url}
                      alt="Store Logo Preview"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <div className="text-center text-[#858779]">
                      <FiImage size={35} className="mx-auto mb-2" />
                      <p className="text-xs">No logo uploaded</p>
                    </div>
                  )}
                </div>

                {/* UPLOAD CONTROLS */}
                <div className="flex-1">

                  <p className="text-sm font-medium text-[#284333]">
                    Store Brand Logo
                  </p>

                  <p className="mt-1 text-xs text-[#858779]">
                    Recommended: PNG with transparent background.
                    JPG, PNG, and WEBP are supported. Maximum 5 MB.
                  </p>

                  <div className="mt-4 flex flex-wrap gap-3">

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleLogoChange}
                      className="hidden"
                    />

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingLogo}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#deded3] px-4 py-2.5 text-sm font-medium text-[#284333] transition hover:bg-[#eef1eb] disabled:opacity-50"
                    >
                      <FiImage size={16} />
                      Choose Image
                    </button>

                    {selectedLogo && (
                      <button
                        type="button"
                        onClick={handleRemoveSelectedLogo}
                        disabled={uploadingLogo}
                        className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        <FiX size={16} />
                        Cancel
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handleUploadLogo}
                      disabled={!selectedLogo || uploadingLogo}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#284d3b] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-[#365b47] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <FiUpload size={16} />
                      {uploadingLogo ? "Uploading..." : "Upload Logo"}
                    </button>

                  </div>

                  {selectedLogo && (
                    <p className="mt-3 text-xs text-[#858779]">
                      Selected: {selectedLogo.name}
                    </p>
                  )}

                </div>
              </div>
            </section>

            {/* STORE SETTINGS FORM */}
            <form onSubmit={handleSubmit} className="space-y-6">

              {sections.map((section) => {
                const Icon = section.icon;

                return (
                  <section
                    key={section.title}
                    className="overflow-hidden rounded-xl border border-[#deded3] bg-white"
                  >
                    <div className="flex items-center gap-3 border-b border-[#deded3] px-5 py-4">
                      <div className="rounded-lg bg-[#eef1eb] p-2.5 text-[#365b47]">
                        <Icon size={20} />
                      </div>

                      <div>
                        <h2 className="font-semibold text-[#284333]">
                          {section.title}
                        </h2>
                        <p className="mt-1 text-xs text-[#858779]">
                          {section.description}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-5 p-5 md:grid-cols-2">

                      {section.fields.map((field) => (
                        <div
                          key={field.name}
                          className={field.textarea ? "md:col-span-2" : ""}
                        >
                          <label className="mb-2 block text-sm font-medium text-[#284333]">
                            {field.label}
                          </label>

                          {field.textarea ? (
                            <textarea
                              name={field.name}
                              value={settings[field.name] || ""}
                              onChange={handleChange}
                              placeholder={field.placeholder}
                              rows={3}
                              className="w-full rounded-lg border border-[#deded3] bg-[#fffefa] px-4 py-3 text-sm text-[#284333] outline-none transition placeholder:text-[#aaa99e] focus:border-[#365b47] focus:ring-2 focus:ring-[#365b47]/10"
                            />
                          ) : (
                            <input
                              type={field.type || "text"}
                              name={field.name}
                              value={settings[field.name] || ""}
                              onChange={handleChange}
                              placeholder={field.placeholder}
                              className="w-full rounded-lg border border-[#deded3] bg-[#fffefa] px-4 py-3 text-sm text-[#284333] outline-none transition placeholder:text-[#aaa99e] focus:border-[#365b47] focus:ring-2 focus:ring-[#365b47]/10"
                            />
                          )}
                        </div>
                      ))}

                    </div>
                  </section>
                );
              })}

              {/* SAVE BUTTON */}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#284d3b] px-6 py-3 text-sm font-medium text-white transition hover:bg-[#365b47] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <FiSave size={17} />
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>

            </form>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
