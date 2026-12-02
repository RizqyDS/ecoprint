
import { useMemo, useState } from "react";
import products from "../../data/products";

// Mengubah value category menjadi label collection
const getCollection = (category) => {
  const collections = {
    wear: "Wear & carry",
    home: "Home & living",
    gift: "Paper & gifts",
  };

  return collections[category] || category;
};

// Status stok produk
const getStockStatus = (stock) => {
  if (stock <= 8) return "Low stock";
  return "In stock";
};

// Badge stok
function StockBadge({ stock }) {
  const status = getStockStatus(stock);
  const isLow = status === "Low stock";

  return (
    <span
      className={`inline-block rounded px-2.5 py-1 text-[10px] whitespace-nowrap ${
        isLow
          ? "bg-[#f5ead3] text-[#a87931]"
          : "bg-[#e5ecdf] text-[#496a4e]"
      }`}
    >
      {stock} in stock
    </span>
  );
}

// Badge status
function ProductStatus({ status }) {
  const styles = {
    Active: "bg-[#e5ecdf] text-[#496a4e]",
    Draft: "bg-[#f5ead3] text-[#a87931]",
    Archived: "bg-[#e9ebe4] text-[#777b70]",
  };

  return (
    <span
      className={`inline-block rounded px-2.5 py-1 text-[10px] ${styles[status]}`}
    >
      {status}
    </span>
  );
}

// Statistik
function StatCard({ title, value, description }) {
  return (
    <div className="bg-[#fffefa] border border-[#deded3] rounded-md p-4">
      <p className="text-xs text-[#85877b]">{title}</p>

      <h2 className="text-3xl font-medium text-[#294638] mt-2">
        {value}
      </h2>

      <p className="text-[10px] text-[#476650] mt-3">
        {description}
      </p>
    </div>
  );
}

export default function AdminProducts() {
  const [activeTab, setActiveTab] = useState("All products");
  const [search, setSearch] = useState("");
  const [collectionFilter, setCollectionFilter] =
    useState("All collections");
  const [stockFilter, setStockFilter] = useState("All stock");

  // Menyiapkan data produk untuk admin
  const adminProducts = useMemo(() => {
    return products.map((product) => ({
      ...product,
      sku:
        product.sku ||
        `ECO-${String(product.category).toUpperCase()}-${String(
          product.id
        ).padStart(3, "0")}`,
      sold: product.sold || 0,
      status: product.status || "Active",
      collection: getCollection(product.category),
    }));
  }, []);

  // Menghitung statistik
  const activeProducts = adminProducts.filter(
    (product) => product.status === "Active"
  );

  const availablePieces = activeProducts.reduce(
    (total, product) => total + Number(product.stock || 0),
    0
  );

  const lowStockProducts = activeProducts.filter(
    (product) => product.stock <= 8
  );

  const piecesSold = adminProducts.reduce(
    (total, product) => total + Number(product.sold || 0),
    0
  );

  // Menghitung jumlah tab
  const tabCounts = {
    "All products": adminProducts.length,
    Active: adminProducts.filter((p) => p.status === "Active").length,
    Drafts: adminProducts.filter((p) => p.status === "Draft").length,
    Archived: adminProducts.filter((p) => p.status === "Archived").length,
  };

  const tabs = [
    "All products",
    "Active",
    "Drafts",
    "Archived",
  ];

  // Filter produk
  const filteredProducts = adminProducts.filter((product) => {
    const matchesTab =
      activeTab === "All products" ||
      (activeTab === "Drafts"
        ? product.status === "Draft"
        : activeTab === "Archived"
        ? product.status === "Archived"
        : product.status === activeTab);

    const matchesSearch =
      product.name.toLowerCase().includes(search.toLowerCase()) ||
      product.sku.toLowerCase().includes(search.toLowerCase());

    const matchesCollection =
      collectionFilter === "All collections" ||
      product.collection === collectionFilter;

    const matchesStock =
      stockFilter === "All stock" ||
      (stockFilter === "Low stock" && product.stock <= 8) ||
      (stockFilter === "In stock" && product.stock > 8) ||
      (stockFilter === "Out of stock" && product.stock <= 0);

    return (
      matchesTab &&
      matchesSearch &&
      matchesCollection &&
      matchesStock
    );
  });

  // Data collection
  const collections = [
    {
      name: "Wear & carry",
      category: "wear",
      description: "Everyday botanical accessories",
    },
    {
      name: "Home & living",
      category: "home",
      description: "Natural pieces for your home",
    },
    {
      name: "Paper & gifts",
      category: "gift",
      description: "Thoughtful botanical gifts",
    },
  ];

  // Export CSV
  const exportProducts = () => {
    const headers = [
      "Product",
      "SKU",
      "Collection",
      "Price",
      "Available",
      "Sold",
      "Status",
    ];

    const rows = filteredProducts.map((product) => [
      product.name,
      product.sku,
      product.collection,
      product.price,
      product.stock,
      product.sold,
      product.status,
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "arkaz-products.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#f2f3ec] text-[#294638] flex">

      {/* SIDEBAR */}
      <aside className="hidden lg:flex w-[225px] bg-[#284d3b] text-[#dce5d9] flex-col shrink-0 min-h-screen px-5 py-7">

        <div className="text-3xl font-primary text-white mb-10">
          ♧ ecoprint
        </div>

        <p className="text-[10px] tracking-wider text-[#a9b9a9] mb-7">
          STUDIO ADMIN
        </p>

        <nav className="space-y-2 text-sm">
          {[
            ["▦", "Overview", "/admin"],
            ["▣", "Orders & bookings", "/admin/orders"],
            ["⬡", "Products", "/admin/products"],
            ["◦", "Customers", "/admin/customers"],
            ["↗", "Sales & reports", "/admin/reports"],
            ["♧", "Discounts", "/admin/discounts"],
          ].map(([icon, label, path]) => (
            <a
              key={label}
              href={path}
              className={`flex items-center gap-3 px-3 py-3 rounded ${
                label === "Products"
                  ? "bg-[#426653] text-white"
                  : "hover:bg-[#365b47]"
              }`}
            >
              <span>{icon}</span>
              <span>{label}</span>

              {label === "Products" && (
                <span className="ml-auto text-xs">
                  {adminProducts.length}
                </span>
              )}

              {label === "Orders & bookings" && (
                <span className="ml-auto text-xs">12</span>
              )}
            </a>
          ))}
        </nav>

        <div className="border-t border-[#496957] mt-7 pt-5 space-y-2 text-sm">
          <a href="#" className="block px-3 py-3">⚙ Settings</a>
          <a href="#" className="block px-3 py-3">ⓘ Help & support</a>
          <a href="/" className="block px-3 py-3">↗ Visit storefront</a>
        </div>

        <div className="bg-[#365b47] p-4 rounded mt-8">
          <p className="text-2xl mb-2">♧</p>

          <h3 className="font-primary text-xl text-white">
            Room to grow.
          </h3>

          <p className="text-xs text-[#bdcdbf] mt-2 leading-5">
            Your next botanical collection starts with a single leaf.
          </p>

          <a href="#" className="text-xs text-white block mt-4">
            Add a new product ↗
          </a>
        </div>

        <div className="mt-auto border-t border-[#496957] pt-5 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#e8ecdf] text-[#294638] flex items-center justify-center text-xs">
            NS
          </div>

          <div>
            <p className="text-xs text-white">Nadia Sari</p>
            <p className="text-[10px] text-[#a9b9a9]">Studio owner</p>
          </div>
        </div>

      </aside>

      {/* MAIN CONTENT */}
      <div className="flex-1 min-w-0">

        {/* TOPBAR */}
        <header className="h-[66px] bg-[#fffefa] border-b border-[#deded3] flex items-center justify-between px-5 lg:px-7">

          <p className="text-xs text-[#85877b]">
            Workspace&nbsp; / &nbsp;Products
          </p>

          <div className="flex items-center gap-5">
            <div className="hidden sm:block bg-[#f5f4ee] px-4 py-3 rounded w-52 text-xs text-[#85877b]">
              ⌕ &nbsp; Search orders, products...
            </div>

            <span>♧</span>

            <div className="w-8 h-8 rounded-full bg-[#e8ecdf] flex items-center justify-center text-[10px]">
              NS
            </div>
          </div>

        </header>

        <main className="p-5 lg:p-7">

          {/* PAGE TITLE */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">

            <div>
              <h1 className="text-3xl lg:text-4xl font-primary">
                Products
              </h1>

              <p className="text-xs text-[#85877b] mt-2">
                Thoughtfully made pieces. Carefully managed, leaf by leaf.
              </p>
            </div>

            <button
              type="button"
              className="bg-[#284d3b] text-white px-4 py-3 rounded text-xs hover:bg-[#1d3d2d] transition"
            >
              Add product&nbsp; +
            </button>

          </div>

          {/* STATISTICS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-5">

            <StatCard
              title="Active products"
              value={activeProducts.length}
              description="Across 3 collections"
            />

            <StatCard
              title="Available pieces"
              value={availablePieces}
              description="Ready to reserve & order"
            />

            <StatCard
              title="Low-stock products"
              value={lowStockProducts.length}
              description={`${lowStockProducts.reduce(
                (total, product) => total + product.stock,
                0
              )} pieces across ${lowStockProducts.length} products`}
            />

            <StatCard
              title="Pieces sold"
              value={piecesSold}
              description="Based on recorded sales"
            />

          </div>

          {/* LOW STOCK ALERT */}
          {lowStockProducts.length > 0 && (
            <div className="bg-[#f5ecd8] text-[#66583c] rounded p-4 flex flex-wrap items-center justify-between gap-3 mb-5">

              <p className="text-xs">
                ♧ &nbsp; A little room to replenish.{" "}
                {lowStockProducts.map((product) => product.name).join(" and ")}{" "}
                {lowStockProducts.length === 1 ? "is" : "are"} running low.
              </p>

              <button
                type="button"
                onClick={() => setStockFilter("Low stock")}
                className="text-xs text-[#a87931]"
              >
                Review low stock&nbsp; →
              </button>

            </div>
          )}

          {/* PRODUCT TABLE */}
          <section className="bg-[#fffefa] border border-[#deded3] rounded-md">

            {/* TABS */}
            <div className="px-5 pt-5">

              <div className="flex gap-6 overflow-x-auto border-b border-[#deded3]">

                {tabs.map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`text-xs pb-4 whitespace-nowrap ${
                      activeTab === tab
                        ? "text-[#294638] font-semibold border-b-2 border-[#426653]"
                        : "text-[#85877b]"
                    }`}
                  >
                    {tab} &nbsp; {tabCounts[tab]}
                  </button>
                ))}

              </div>

            </div>

            {/* FILTERS */}
            <div className="p-5 flex flex-col xl:flex-row gap-3 justify-between">

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="⌕  Search product name or SKU"
                className="bg-[#f5f4ee] rounded px-4 py-3 text-xs w-full xl:max-w-xs outline-none focus:ring-1 focus:ring-[#426653]"
              />

              <div className="flex flex-wrap gap-2">

                <select
                  value={collectionFilter}
                  onChange={(e) => setCollectionFilter(e.target.value)}
                  className="border border-[#deded3] rounded px-3 py-2 text-xs bg-white outline-none"
                >
                  <option>All collections</option>
                  <option>Wear & carry</option>
                  <option>Home & living</option>
                  <option>Paper & gifts</option>
                </select>

                <select
                  value={stockFilter}
                  onChange={(e) => setStockFilter(e.target.value)}
                  className="border border-[#deded3] rounded px-3 py-2 text-xs bg-white outline-none"
                >
                  <option>All stock</option>
                  <option>In stock</option>
                  <option>Low stock</option>
                  <option>Out of stock</option>
                </select>

                <button
                  type="button"
                  onClick={exportProducts}
                  className="border border-[#deded3] rounded px-3 py-2 text-xs hover:bg-[#f5f4ee]"
                >
                  Export&nbsp; ↓
                </button>

              </div>

            </div>

            {/* TABLE */}
            <div className="overflow-x-auto">

              <table className="w-full text-left min-w-[850px]">

                <thead className="bg-[#f0f1e9] text-[10px] text-[#85877b]">
                  <tr>
                    <th className="px-5 py-3 font-medium">Product</th>
                    <th className="px-5 py-3 font-medium">Collection</th>
                    <th className="px-5 py-3 font-medium">Price</th>
                    <th className="px-5 py-3 font-medium">Available</th>
                    <th className="px-5 py-3 font-medium">Sold</th>
                    <th className="px-5 py-3 font-medium">Status</th>
                    <th className="px-5 py-3"></th>
                  </tr>
                </thead>

                <tbody>

                  {filteredProducts.map((product) => (
                    <tr
                      key={product.id}
                      className="border-b border-[#deded3] hover:bg-[#fafaf5] transition"
                    >

                      {/* PRODUCT */}
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">

                          <img
                            src={product.image}
                            alt={product.name}
                            className="w-12 h-12 object-cover"
                          />

                          <div>
                            <p className="text-xs font-medium">
                              {product.name}
                            </p>

                            <p className="text-[10px] text-[#85877b] mt-1">
                              {product.sku}
                            </p>
                          </div>

                        </div>
                      </td>

                      {/* COLLECTION */}
                      <td className="px-5 py-3 text-xs whitespace-nowrap">
                        {product.collection}
                      </td>

                      {/* PRICE */}
                      <td className="px-5 py-3 text-xs whitespace-nowrap">
                        ${Number(product.price).toFixed(2)}
                      </td>

                      {/* STOCK */}
                      <td className="px-5 py-3">
                        <StockBadge stock={product.stock} />
                      </td>

                      {/* SOLD */}
                      <td className="px-5 py-3 text-xs">
                        {product.sold}
                      </td>

                      {/* STATUS */}
                      <td className="px-5 py-3">
                        <ProductStatus status={product.status} />
                      </td>

                      {/* ACTION */}
                      <td className="px-5 py-3 text-lg">
                        <button
                          type="button"
                          aria-label={`More actions for ${product.name}`}
                        >
                          ···
                        </button>
                      </td>

                    </tr>
                  ))}

                  {filteredProducts.length === 0 && (
                    <tr>
                      <td
                        colSpan="7"
                        className="text-center py-10 text-sm text-[#85877b]"
                      >
                        No products found.
                      </td>
                    </tr>
                  )}

                </tbody>

              </table>

            </div>

            {/* TABLE FOOTER */}
            <div className="px-5 py-4 text-[10px] text-[#85877b]">
              Showing {filteredProducts.length} of {adminProducts.length} products · Prices in USD
            </div>

          </section>

          {/* BOTTOM INFORMATION */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 mt-5">

            {/* SMALL BATCH PLANNING */}
            <section className="bg-[#fffefa] border border-[#deded3] rounded-md p-5">

              <div className="flex justify-between items-center mb-5">
                <h2 className="font-semibold text-sm">
                  Small-batch planning
                </h2>

                <span className="text-[10px] text-[#85877b]">
                  Inventory notes
                </span>
              </div>

              {lowStockProducts.length > 0 ? (
                <div className="space-y-5">

                  {lowStockProducts.map((product) => (
                    <div key={product.id}>

                      <div className="flex justify-between items-center gap-3">
                        <p className="text-xs">
                          {product.name}
                        </p>

                        <span className="bg-[#f5ead3] text-[#a87931] rounded px-2 py-1 text-[10px] whitespace-nowrap">
                          {product.stock} available
                        </span>
                      </div>

                      <p className="text-[10px] text-[#85877b] mt-3">
                        Review stock and prepare the next batch.
                      </p>

                    </div>
                  ))}

                </div>
              ) : (
                <p className="text-xs text-[#85877b]">
                  All products have sufficient stock.
                </p>
              )}

              <p className="text-[10px] text-[#85877b] mt-6">
                Low-stock threshold: 8 pieces or fewer · Reserved pieces excluded
              </p>

            </section>

            {/* COLLECTIONS */}
            <section className="bg-[#fffefa] border border-[#deded3] rounded-md p-5">

              <div className="flex justify-between items-center mb-5">
                <h2 className="font-semibold text-sm">
                  Your collections
                </h2>

                <span className="text-[10px] text-[#85877b]">
                  Manage collections ↗
                </span>
              </div>

              <div className="space-y-4">

                {collections.map((collection) => {
                  const collectionProducts = adminProducts.filter(
                    (product) =>
                      product.category === collection.category
                  );

                  const totalStock = collectionProducts.reduce(
                    (total, product) => total + Number(product.stock || 0),
                    0
                  );

                  const image = collectionProducts[0]?.image;

                  return (
                    <button
                      key={collection.category}
                      type="button"
                      onClick={() =>
                        setCollectionFilter(collection.name)
                      }
                      className="w-full flex items-center gap-3 text-left group"
                    >

                      {image ? (
                        <img
                          src={image}
                          alt={collection.name}
                          className="w-12 h-12 object-cover"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-[#e9ebe4]" />
                      )}

                      <div className="flex-1">
                        <p className="text-xs">
                          {collection.name}
                        </p>

                        <p className="text-[10px] text-[#85877b] mt-1">
                          {collectionProducts.length} products · {totalStock} pieces available
                        </p>
                      </div>

                      <span className="text-sm group-hover:translate-x-1 transition">
                        ↗
                      </span>

                    </button>
                  );
                })}

              </div>

            </section>

          </div>

          {/* BOTANICAL NOTE */}
          <div className="bg-[#e8ecdf] text-[#426653] p-4 mt-5 flex items-center gap-4">
            <span className="text-xl">♧</span>

            <p className="text-xs leading-5">
              Every print is unique. Keep product photographs, botanical
              palettes and care instructions up to date so customers know
              what makes their piece special.
            </p>
          </div>

          {/* FOOTER */}
          <footer className="flex flex-col sm:flex-row justify-between gap-2 text-[10px] text-[#85877b] mt-7 pb-3">
            <p>© 2026 Ecoprint Studio</p>
            <p>Last synced just now · All systems healthy</p>
          </footer>

        </main>

      </div>
    </div>
  );
}
