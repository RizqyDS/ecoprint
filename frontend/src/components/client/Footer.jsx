import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

const API_BASE = "http://localhost:5001/api";

const initialStore = {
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
};

export default function Footer() {
  const { t, i18n } = useTranslation();
  const [store, setStore] = useState(initialStore);

  useEffect(() => {
    const fetchStoreSettings = async () => {
      try {
        const response = await fetch(`${API_BASE}/settings/public`);
        const result = await response.json();

        if (!response.ok) {
          throw new Error("Failed to load store settings.");
        }

        setStore({
          ...initialStore,
          ...result.settings,
        });
      } catch (error) {
        console.error("Footer store settings error:", error);
      }
    };

    fetchStoreSettings();
  }, []);

  const changeLanguage = (language) => {
    i18n.changeLanguage(language);
    localStorage.setItem("arkaz-language", language);
  };

  const fullAddress = [
    store.address,
    store.city,
    store.province,
    store.postal_code,
  ]
    .filter(Boolean)
    .join(", ");

  const whatsappNumber = store.whatsapp?.replace(/\D/g, "");

  const getExternalUrl = (url) => {
    if (!url) return "";
    return /^https?:\/\//i.test(url) ? url : `https://${url}`;
  };

  return (
    <footer className="bg-secondary text-primary pt-16 pb-7">
      <div className="container mx-auto px-4 lg:px-8">
        {/* FOOTER MAIN */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-12 lg:gap-14 pb-12">
          {/* BRAND */}
          <div className="flex flex-col gap-5">
            <Link to="/" className="w-fit flex items-center gap-3">
              {store.logo_url && (
                <div className="bg-white rounded-lg p-2 flex items-center justify-center">
                  <img
                    src={store.logo_url}
                    alt={store.store_name}
                    className="h-12 max-w-32 object-contain"
                  />
                </div>
              )}

              <h1 className="text-3xl font-primary text-primary">
                {store.store_name || "Arkaz"}
              </h1>
            </Link>

            <p className="text-support text-sm leading-7 max-w-sm">
              {store.description || t("footer.description")}
            </p>

            <p className="text-support text-xs leading-6">
              {t("footer.handcrafted")}
            </p>
          </div>
          {/* EXPLORE */}
          <div className="flex flex-col items-start gap-4">
            <h3 className="text-primary text-xs font-semibold tracking-wider uppercase mb-1">
              {t("footer.explore")}
            </h3>

            <Link
              to="/products"
              className="text-support text-sm hover:text-primary transition"
            >
              {t("footer.allProducts")}
            </Link>

            <Link
              to="/products"
              className="text-support text-sm hover:text-primary transition"
            >
              {t("footer.wearCarry")}
            </Link>

            <Link
              to="/products"
              className="text-support text-sm hover:text-primary transition"
            >
              {t("footer.homeLiving")}
            </Link>

            <Link
              to="/products"
              className="text-support text-sm hover:text-primary transition"
            >
              {t("footer.giftCards")}
            </Link>
          </div>
          {/* OUR WORLD */}
          <div className="flex flex-col items-start gap-4">
            <h3 className="text-primary text-xs font-semibold tracking-wider uppercase mb-1">
              {t("footer.ourWorld")}
            </h3>

            <Link
              to="/story"
              className="text-support text-sm hover:text-primary transition"
            >
              {t("footer.ourStory")}
            </Link>

            <Link
              to="/process"
              className="text-support text-sm hover:text-primary transition"
            >
              {t("footer.process")}
            </Link>

            <Link
              to="/journal"
              className="text-support text-sm hover:text-primary transition"
            >
              {t("footer.journal")}
            </Link>

            <Link
              to="/process"
              className="text-support text-sm hover:text-primary transition"
            >
              {t("footer.careGuide")}
            </Link>
          </div>

          {/* CONTACT */}
          <div className="flex flex-col items-start gap-4">
            <h3 className="text-primary text-xs font-semibold tracking-wider uppercase mb-1">
              Contact
            </h3>

            {/* CONTACT DETAILS */}
            {store.email && (
              <a
                href={`mailto:${store.email}`}
                className="text-support text-sm break-all hover:text-primary transition"
              >
                {store.email}
              </a>
            )}

            {store.phone && (
              <a
                href={`tel:${store.phone.replace(/[^\d+]/g, "")}`}
                className="text-support text-sm hover:text-primary transition"
              >
                {store.phone}
              </a>
            )}

            {whatsappNumber && (
              <a
                href={`https://wa.me/${whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-support text-sm hover:text-primary transition"
              >
                WhatsApp: {store.whatsapp}
              </a>
            )}

            {fullAddress && (
              <p className="text-support text-sm leading-6 max-w-xs">
                {fullAddress}
              </p>
            )}
          </div>
        </div>{" "}
        {/* END FOOTER MAIN */}
        {/* DIVIDER */}
        <div className="border-t border-white/20" />
        {/* FOOTER BOTTOM */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-7 pt-8">
          {/* COPYRIGHT */}
          <p className="text-support text-xs">{t("footer.copyright")}</p>

          {/* SOCIAL LINKS & LANGUAGE */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            {store.instagram && (
              <a
                href={getExternalUrl(store.instagram)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-support text-xs hover:text-primary transition"
              >
                Instagram
              </a>
            )}

            {store.website && (
              <a
                href={getExternalUrl(store.website)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-support text-xs hover:text-primary transition"
              >
                Website
              </a>
            )}

            <Link
              to="/privacy"
              className="text-support text-xs hover:text-primary transition"
            >
              Privacy policy
            </Link>

            <Link
              to="/terms"
              className="text-support text-xs hover:text-primary transition"
            >
              Terms
            </Link>

            {/* LANGUAGE SWITCHER */}
            <div className="flex items-center gap-3 text-sm border-l border-primary/20 pl-6">
              <button
                type="button"
                onClick={() => changeLanguage("id")}
                className={`transition ${
                  i18n.resolvedLanguage?.startsWith("id")
                    ? "text-primary font-semibold"
                    : "text-primary/50 hover:text-primary"
                }`}
              >
                Indonesia
              </button>

              <span className="text-primary/40">|</span>

              <button
                type="button"
                onClick={() => changeLanguage("en")}
                className={`transition ${
                  i18n.resolvedLanguage?.startsWith("en")
                    ? "text-primary font-semibold"
                    : "text-primary/50 hover:text-primary"
                }`}
              >
                English
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
