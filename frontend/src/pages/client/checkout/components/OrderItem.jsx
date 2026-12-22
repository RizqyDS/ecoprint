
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

export default function OrderItem({
  product,
  quantity,
  onQuantityChange,
}) {
  const decrease = () => {
    onQuantityChange(Math.max(1, quantity - 1));
  };

  const increase = () => {
    onQuantityChange(
      Math.min(Number(product.stock), quantity + 1)
    );
  };

  return (
    <div className="border border-gray-300 bg-white p-4 flex gap-4 items-center">

      <img
        src={getProductImage(product)}
        alt={product.name}
        className="w-20 h-20 object-cover"
      />

      <div className="flex-1 min-w-0">
        <h3 className="font-primary text-lg">
          {product.name}
        </h3>

        <p className="text-xs text-gray-500 mt-1">
          {product.material || "Botanical product"}
        </p>

        <div className="flex items-center gap-3 mt-3">
          <div className="flex border border-gray-300 items-center">
            <button
              type="button"
              onClick={decrease}
              disabled={quantity <= 1}
              className="px-3 py-1 disabled:opacity-40"
            >
              -
            </button>

            <span className="px-2 text-xs">
              {quantity}
            </span>

            <button
              type="button"
              onClick={increase}
              disabled={quantity >= Number(product.stock)}
              className="px-3 py-1 disabled:opacity-40"
            >
              +
            </button>
          </div>

          <span className="text-xs text-gray-500">
            Stock: {product.stock}
          </span>
        </div>
      </div>

      <p className="text-sm font-medium whitespace-nowrap">
        {formatRupiah(Number(product.price) * quantity)}
      </p>
    </div>
  );
}
