
const formatRupiah = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value || 0);

function getProductImage(product) {
  return (
    product.image_url ||
    (Array.isArray(product.image_gallery)
      ? product.image_gallery[0]?.url || product.image_gallery[0]
      : null) ||
    product.image ||
    "/placeholder.png"
  );
}

export default function OrderSummary({
  cartItems,
  subtotal,
  total,
  deliveryMethod,
  isSubmitting = false,
}) {
  const isStandardDelivery = deliveryMethod === "standard";

  return (
    <aside className="bg-[#eae5d8] p-6 lg:sticky lg:top-6">

      <h2 className="text-2xl font-primary mb-6">
        Your little pieces of nature.
      </h2>

      {/* PRODUCT SUMMARY */}
      <div className="space-y-5 pb-6 border-b border-gray-300">
        {cartItems.map((item) => (
          <div
            key={item.id}
            className="flex gap-4"
          >
            <img
              src={getProductImage(item)}
              alt={item.name}
              className="w-20 h-20 object-cover"
            />

            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-medium">
                {item.name}
              </h3>

              <p className="text-xs text-gray-500 mt-2 capitalize">
                {item.material || "Botanical product"}
              </p>

              <p className="text-xs mt-2">
                Qty: {item.quantity}
              </p>

              <p className="text-xs font-medium mt-1">
                {formatRupiah(
                  Number(item.price || 0) * Number(item.quantity || 0)
                )}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* PRICE DETAILS */}
      <div className="space-y-4 py-6 border-b border-gray-300 text-sm">

        <div className="flex justify-between gap-4">
          <span className="text-gray-500">Items</span>
          <span>
            {cartItems.reduce(
              (sum, item) => sum + Number(item.quantity || 0),
              0
            )}{" "}
            items
          </span>
        </div>

        <div className="flex justify-between gap-4">
          <span className="text-gray-500">Subtotal</span>
          <span>{formatRupiah(subtotal)}</span>
        </div>

        <div className="flex justify-between gap-4">
          <span className="text-gray-500">Shipping</span>

          <span className="text-right">
            {isStandardDelivery
              ? "To be confirmed"
              : "Free"}
          </span>
        </div>

        <div className="flex justify-between">
          <span className="text-gray-500">Tax</span>
          <span>Included</span>
        </div>
      </div>

      {/* TOTAL */}
      <div className="flex justify-between items-center py-6 gap-3">
        <span className="text-sm font-medium">
          Estimated total
        </span>

        <span className="text-2xl font-primary text-right">
          {formatRupiah(total)}
        </span>
      </div>

      {isStandardDelivery && (
        <p className="text-xs text-gray-500 mb-5 leading-5">
          Shipping fee will be confirmed by our team after your order.
          Your final total may change.
        </p>
      )}

      {/* DISCOUNT CODE */}
      <div className="flex bg-white mb-5 opacity-60">
        <input
          type="text"
          placeholder="Gift card or discount code"
          className="w-full min-w-0 p-3 text-xs outline-none"
          disabled
        />

        <span className="px-4 flex items-center text-xs text-gray-400">
          Apply
        </span>
      </div>

      {/* SUBMIT BUTTON */}
      <button
        type="submit"
        disabled={isSubmitting || cartItems.length === 0}
        className="w-full bg-[#284d3b] text-white py-4 text-sm hover:bg-[#1d3c2d] transition disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {isSubmitting
          ? "Submitting your order..."
          : "Reserve & continue to payment ↗"}
      </button>

      <p className="text-[10px] text-gray-500 text-center mt-5 leading-5">
        Your order will be saved once submitted.
        No payment has been taken yet.
      </p>

      {/* BRAND PROMISE */}
      <div className="space-y-5 mt-10">

        <div className="flex gap-3">
          <span>♧</span>
          <div>
            <p className="text-xs font-medium">
              A print as unique as you
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Every piece has its own natural variations.
            </p>
          </div>
        </div>

        <div className="flex gap-3">
          <span>◇</span>
          <div>
            <p className="text-xs font-medium">
              Wrapped with care
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Thoughtfully packed for you.
            </p>
          </div>
        </div>

        <div className="flex gap-3">
          <span>♡</span>
          <div>
            <p className="text-xs font-medium">
              We're here to help
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Contact us anytime.
            </p>
          </div>
        </div>

      </div>
    </aside>
  );
}
