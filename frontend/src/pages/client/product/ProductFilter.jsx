const formatPrice = (price) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(price || 0));

function ProductFilter({
  selectedMaterials,
  setSelectedMaterials,
  priceRange,
  setPriceRange,
  maxPrice = 0,
}) {
  const materials = [
    { label: "Silk", value: "silk" },
    { label: "Linen", value: "linen" },
    { label: "Organic Cotton", value: "organic-cotton" },
    { label: "Handmade Paper", value: "handmade-paper" },
  ];

  const safeMaxPrice = Math.max(Number(maxPrice) || 0, 1);

  const handleCheckbox = (value) => {
    if (selectedMaterials.includes(value)) {
      setSelectedMaterials(selectedMaterials.filter((item) => item !== value));
    } else {
      setSelectedMaterials([...selectedMaterials, value]);
    }
  };

  const minPosition = (priceRange.min / safeMaxPrice) * 100;

  const maxPosition = (priceRange.max / safeMaxPrice) * 100;

  return (
    <aside className="w-full md:w-64 shrink-0">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">Filter</h2>

        <button
          type="button"
          onClick={() => {
            setSelectedMaterials([]);
            setPriceRange({
              min: 0,
              max: Number(maxPrice) || 0,
            });
          }}
          className="text-sm underline text-gray-500 cursor-pointer"
        >
          Clear All
        </button>
      </div>

      {/* MATERIAL FILTER */}
      <div className="border-b border-gray-300 pb-6 mb-6">
        <h3 className="font-semibold mb-4">Material</h3>

        <div className="flex flex-col gap-3">
          {materials.map((item) => (
            <label
              key={item.value}
              className="flex items-center gap-3 text-sm cursor-pointer"
            >
              <input
                type="checkbox"
                checked={selectedMaterials.includes(item.value)}
                onChange={() => handleCheckbox(item.value)}
                className="w-4 h-4 accent-black"
              />

              {item.label}
            </label>
          ))}
        </div>
      </div>

      {/* PRICE FILTER */}
      <div className="pb-6">
        <h3 className="font-semibold mb-5">Price Range</h3>

        <div className="flex justify-between gap-2 text-xs mb-4">
          <span>{formatPrice(priceRange.min)}</span>
          <span>{formatPrice(priceRange.max)}</span>
        </div>

        <div className="relative h-6 flex items-center">
          <div className="absolute w-full h-1 rounded-full bg-gray-300" />

          <div
            className="absolute h-1 rounded-full bg-black"
            style={{
              left: `${minPosition}%`,
              right: `${100 - maxPosition}%`,
            }}
          />

          {/* MINIMUM HANDLE */}
          <input
            type="range"
            min="0"
            max={safeMaxPrice}
            step="1000"
            value={priceRange.min}
            onChange={(e) =>
              setPriceRange((prev) => ({
                ...prev,
                min: Math.min(Number(e.target.value), prev.max),
              }))
            }
            className="range-input"
          />

          {/* MAXIMUM HANDLE */}
          <input
            type="range"
            min="0"
            max={safeMaxPrice}
            step="1000"
            value={priceRange.max}
            onChange={(e) =>
              setPriceRange((prev) => ({
                ...prev,
                max: Math.max(Number(e.target.value), prev.min),
              }))
            }
            className="range-input"
          />
        </div>

        <div className="flex justify-between text-xs text-gray-500 mt-3">
          <span>Min Price</span>
          <span>Max Price</span>
        </div>
      </div>
    </aside>
  );
}

export default ProductFilter;
