export default function OrderItem({
  product,
  quantity,
  setQuantity,
}) {
  const decrease = () => {
    setQuantity((prev) => Math.max(1, prev - 1));
  };

  const increase = () => {
    setQuantity((prev) =>
      Math.min(product.stock, prev + 1)
    );
  };

  return (
    <div className="border border-gray-300 bg-white p-4 flex gap-4 items-center">

      <img
        src={product.image}
        alt={product.name}
        className="w-20 h-20 object-cover"
      />

      <div className="flex-1 min-w-0">
        <h3 className="font-primary text-lg">
          {product.name}
        </h3>

        <p className="text-xs text-gray-500 mt-1">
          {product.material}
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
              disabled={quantity >= product.stock}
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
        ${(product.price * quantity).toFixed(2)}
      </p>

    </div>
  );
}