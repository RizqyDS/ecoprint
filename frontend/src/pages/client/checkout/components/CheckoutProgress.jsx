export default function CheckoutProgress() {
  const steps = [
    "Your order & delivery",
    "Payment",
    "Confirmation",
  ];

  return (
    <div className="flex items-center gap-4 md:gap-6 border-b border-gray-300 pb-7 mb-8">
      {steps.map((step, index) => (
        <div key={step} className="flex items-center gap-3">
          <span
            className={`text-xs ${
              index === 0
                ? "font-semibold text-secondary"
                : "text-gray-400"
            }`}
          >
            0{index + 1}
          </span>

          <span
            className={`text-xs capitalize whitespace-nowrap ${
              index === 0
                ? "font-semibold text-secondary"
                : "text-gray-400"
            }`}
          >
            {step}
          </span>

          {index !== steps.length - 1 && (
            <div className="hidden sm:block w-8 md:w-12 h-px bg-gray-300 ml-2" />
          )}
        </div>
      ))}
    </div>
  );
}