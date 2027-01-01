import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiArrowRight, FiCheck, FiCopy } from "react-icons/fi";

const API_URL = "http://localhost:5001/api";

export default function Topbar() {
  const navigate = useNavigate();

  const [discount, setDiscount] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let isActive = true;

    const fetchActiveDiscount = async () => {
      try {
        const response = await fetch(`${API_URL}/discounts/active`);
        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error("Failed to fetch active discounts.");
        }

        if (isActive) {
          setDiscount(data.discounts?.[0] || null);
        }
      } catch (error) {
        console.error("Topbar discount error:", error);

        if (isActive) {
          setDiscount(null);
        }
      }
    };

    fetchActiveDiscount();

    return () => {
      isActive = false;
    };
  }, []);

  const handleCopyCode = async (event) => {
    event.stopPropagation();

    if (!discount?.code) return;

    try {
      await navigator.clipboard.writeText(discount.code);
      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (error) {
      console.error("Failed to copy promo code:", error);
    }
  };

  const handleNavigate = () => {
    navigate("/products");
  };

  if (!discount) return null;

  const discountText =
    discount.description ||
    (discount.discount_type === "percentage"
      ? `Enjoy ${Number(discount.discount_value)}% off your purchase.`
      : `Enjoy Rp${Number(
          discount.discount_value
        ).toLocaleString("id-ID")} off your purchase.`);

  return (
    <section
      onClick={handleNavigate}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          handleNavigate();
        }
      }}
      role="link"
      tabIndex={0}
      aria-label="Shop products and discover our promotion"
      className="bg-secondary text-white cursor-pointer"
    >
      <div className="container mx-auto px-4">
        <div className="flex flex-wrap items-center justify-center gap-2 py-2 text-[10px] md:gap-3 md:text-xs">

          <p className="text-center">
            {discountText}
          </p>

          <span className="text-white/60 tracking-wider">
            USE
          </span>

          <button
            type="button"
            onClick={handleCopyCode}
            aria-label={`Copy promo code ${discount.code}`}
            className="inline-flex items-center gap-1 font-semibold tracking-wider hover:text-white/70 transition-colors"
          >
            {discount.code}

            {copied ? (
              <FiCheck size={12} />
            ) : (
              <FiCopy size={11} />
            )}
          </button>

          <span className="text-white/80">
            {copied ? "Copied!" : ""}
          </span>

          <FiArrowRight
            className="ml-1 shrink-0 transition-transform duration-300 group-hover:translate-x-1"
            size={16}
          />
        </div>
      </div>
    </section>
  );
}