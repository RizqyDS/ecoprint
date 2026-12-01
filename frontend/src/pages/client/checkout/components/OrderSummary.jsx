export default function OrderSummary({
  product,
  quantity,
  subtotal,
  deliveryFee,
  total,
}) {
  return (
    <aside className="bg-[#eae5d8] p-6 lg:sticky lg:top-6">

      <h2 className="text-2xl font-primary mb-6">
        Your little piece of nature.
      </h2>

      {/* PRODUCT SUMMARY */}
      <div className="flex gap-4 pb-6 border-b border-gray-300">

        <img
          src={product.image}
          alt={product.name}
          className="w-20 h-20 object-cover"
        />

        <div className="flex-1">
          <h3 className="text-sm font-medium">
            {product.name}
          </h3>

          <p className="text-xs text-gray-500 mt-2 capitalize">
            {product.material}
          </p>

          <p className="text-xs mt-2">
            Qty: {quantity} · ${(product.price * quantity).toFixed(2)}
          </p>
        </div>

      </div>

      {/* PRICE DETAILS */}
      <div className="space-y-4 py-6 border-b border-gray-300 text-sm">

        <div className="flex justify-between">
          <span className="text-gray-500">Subtotal</span>
          <span>${subtotal.toFixed(2)}</span>
        </div>

        <div className="flex justify-between">
          <span className="text-gray-500">Standard delivery</span>
          <span>
            {deliveryFee === 0
              ? "Free"
              : `$${deliveryFee.toFixed(2)}`}
          </span>
        </div>

        <div className="flex justify-between">
          <span className="text-gray-500">Tax</span>
          <span>Included</span>
        </div>

      </div>

      {/* TOTAL */}
      <div className="flex justify-between items-center py-6">
        <span className="text-sm font-medium">
          Total (USD)
        </span>

        <span className="text-3xl font-primary">
          ${total.toFixed(2)}
        </span>
      </div>

      {/* DISCOUNT CODE */}
      <div className="flex bg-white mb-5">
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

      <button
        type="submit"
        className="w-full bg-[#284d3b] text-white py-4 text-sm hover:bg-[#1d3c2d] transition"
      >
        Reserve & continue to payment ↗
      </button>

      <p className="text-[10px] text-gray-500 text-center mt-5 leading-5">
        Your piece is reserved once you continue.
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