
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function Footer() {
  const { t, i18n } = useTranslation();

  const changeLanguage = (language) => {
    i18n.changeLanguage(language);
    localStorage.setItem("arkaz-language", language);
  };

  return (
    <footer className="bg-secondary text-primary pt-16 pb-7">
      <div className="container mx-auto px-4 lg:px-8">

        {/* FOOTER MAIN */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-16 pb-12">

          {/* BRAND */}
          <div className="flex flex-col gap-5">
            <Link to="/" className="w-fit">
              <h1 className="text-4xl font-primary text-primary">
                Arkaz
              </h1>
            </Link>

            <p className="text-support text-base leading-7 max-w-sm">
              {t("footer.description")}
            </p>

            <p className="text-support text-sm">
              {t("footer.handcrafted")}
            </p>
          </div>

          {/* EXPLORE */}
          <div className="flex flex-col gap-4">
            <h3 className="text-primary text-xs font-medium mb-1">
              {t("footer.explore")}
            </h3>

            <Link
              to="/products"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              {t("footer.allProducts")}
            </Link>

            <Link
              to="/products"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              {t("footer.wearCarry")}
            </Link>

            <Link
              to="/products"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              {t("footer.homeLiving")}
            </Link>

            <Link
              to="/products"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              {t("footer.giftCards")}
            </Link>
          </div>

          {/* OUR WORLD */}
          <div className="flex flex-col gap-4">
            <h3 className="text-primary text-xs font-medium mb-1">
              {t("footer.ourWorld")}
            </h3>

            <Link
              to="/story"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              {t("footer.ourStory")}
            </Link>

            <Link
              to="/process"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              {t("footer.process")}
            </Link>

            <Link
              to="/journal"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              {t("footer.journal")}
            </Link>

            <Link
              to="/process"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              {t("footer.careGuide")}
            </Link>
          </div>

          {/* HERE TO HELP */}
          <div className="flex flex-col gap-4">
            <h3 className="text-primary text-xs font-medium mb-1">
              {t("footer.help")}
            </h3>

            <Link
              to="/shipping"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              {t("footer.shipping")}
            </Link>

            <Link
              to="/checkout"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              {t("footer.trackOrder")}
            </Link>

            <Link
              to="/contact"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              {t("footer.contact")}
            </Link>

            <a
              href="mailto:hello@ecoprint.studio"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              hello@ecoprint.studio
            </a>
          </div>
        </div>

        {/* DIVIDER */}
        <div className="border-t border-white/20" />

        {/* FOOTER BOTTOM */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-7 pt-10">

          {/* COPYRIGHT */}
          <p className="text-support text-xs">
            {t("footer.copyright")}
          </p>

          {/* SOCIAL LINKS & LANGUAGE */}
          <div className="flex flex-wrap items-center gap-6">

            <a
              href="#"
              className="text-support text-xs hover:text-primary transition"
            >
              Instagram
            </a>

            <a
              href="#"
              className="text-support text-xs hover:text-primary transition"
            >
              Pinterest
            </a>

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