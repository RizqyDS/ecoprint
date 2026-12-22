import { Link, useNavigate } from "react-router-dom";
import { FiTrash2, FiMinus, FiPlus, FiShoppingBag } from "react-icons/fi";

import Navbar from "../../components/client/Navbar";
import Footer from "../../components/client/Footer";
import Topbar from "../../components/client/Topbar";
import { useCart } from "../../context/useCart";

const formatRupiah = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value || 0);

export default function Cart() {
  const navigate = useNavigate();

  const {
    cartItems,
    cartSubtotal,
    updateQuantity,
    removeFromCart,
  } = useCart();

  const getProductImage = (product) =>
    product.image_url ||
    (Array.isArray(product.image_gallery)
      ? product.image_gallery[0]?.url || product.image_gallery[0]
      : product.image) ||
    "/placeholder.png";

  return (
    <>
      <Topbar />
      <Navbar />

      <main className="bg-[#fffefa] min-h-screen px-5 md:px-12 lg:px-20 py-16">

        <div className="max-w-7xl mx-auto">

          <div className="mb-12">
            <p className="text-xs uppercase tracking-[0.2em] text-green-800 mb-3">
              Your selection
            </p>

            <h1 className="text-4xl md:text-5xl font-primary">
              Shopping Bag
            </h1>

            <p className="text-sm text-gray-500 mt-3">
              {cartItems.length} {cartItems.length === 1 ? "piece" : "pieces"} in your bag
            </p>
          </div>

          {cartItems.length === 0 ? (
            <div className="text-center py-24 border-t border-gray-200">
              <FiShoppingBag className="mx-auto text-4xl text-gray-400 mb-5" />

              <h2 className="text-2xl font-primary mb-3">
                Your bag is waiting.
              </h2>

              <p className="text-sm text-gray-500 mb-8">
                Discover something naturally beautiful.
              </p>

              <Link
                to="/products"
                className="inline-block bg-[#284d3b] text-white px-8 py-4 text-sm hover:bg-[#1d3c2d] transition"
              >
                Explore Products
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-12">

              {/* CART ITEMS */}
              <div>
                <div className="hidden md:grid grid-cols-[1fr_130px_130px_40px] gap-5 pb-4 border-b border-gray-300 text-xs uppercase tracking-wider text-gray-500">
                  <span>Product</span>
                  <span>Quantity</span>
                  <span>Total</span>
                  <span></span>
                </div>

                <div className="divide-y divide-gray-200">
                  {cartItems.map((item) => (
                    <div
                      key={item.id}
                      className="grid grid-cols-1 md:grid-cols-[1fr_130px_130px_40px] gap-5 items-center py-7"
                    >
                      <div className="flex gap-4 min-w-0">
                        <img
                          src={getProductImage(item)}
                          alt={item.name}
                          className="w-24 h-28 object-cover bg-gray-100"
                        />

                        <div className="min-w-0">
                          <h3 className="font-primary text-lg">
                            {item.name}
                          </h3>

                          <p className="text-xs text-gray-500 mt-2 capitalize">
                            {item.material || "Botanical product"}
                          </p>

                          <p className="text-sm mt-3">
                            {formatRupiah(item.price)}
                          </p>

                          <p className="text-xs text-gray-400 mt-2">
                            Stock: {item.stock}
                          </p>
                        </div>
                      </div>

                      {/* QUANTITY */}
                      <div>
                        <p className="text-xs text-gray-500 mb-2 md:hidden">
                          Quantity
                        </p>

                        <div className="inline-flex border border-gray-300 items-center">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.id, item.quantity - 1)
                            }
                            disabled={item.quantity <= 1}
                            className="px-3 py-2 disabled:opacity-30"
                          >
                            <FiMinus size={12} />
                          </button>

                          <span className="px-3 text-sm">
                            {item.quantity}
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.id, item.quantity + 1)
                            }
                            disabled={item.quantity >= item.stock}
                            className="px-3 py-2 disabled:opacity-30"
                          >
                            <FiPlus size={12} />
                          </button>
                        </div>
                      </div>

                      {/* ITEM TOTAL */}
                      <div>
                        <p className="text-xs text-gray-500 mb-2 md:hidden">
                          Total
                        </p>

                        <p className="text-sm font-medium">
                          {formatRupiah(item.price * item.quantity)}
                        </p>
                      </div>

                      {/* REMOVE */}
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        className="text-gray-400 hover:text-red-600 transition"
                        aria-label={`Remove ${item.name}`}
                      >
                        <FiTrash2 size={17} />
                      </button>
                    </div>
                  ))}
                </div>

                <Link
                  to="/products"
                  className="inline-block text-sm text-green-900 border-b border-green-900 pb-1 mt-5"
                >
                  ← Continue shopping
                </Link>
              </div>

              {/* CART SUMMARY */}
              <aside className="bg-[#eae5d8] p-6 h-fit lg:sticky lg:top-28">
                <h2 className="text-2xl font-primary mb-7">
                  Order Summary
                </h2>

                <div className="flex justify-between text-sm pb-5 border-b border-gray-300">
                  <span className="text-gray-500">
                    Subtotal
                  </span>

                  <span className="font-medium">
                    {formatRupiah(cartSubtotal)}
                  </span>
                </div>

                <div className="flex justify-between text-sm py-5">
                  <span className="text-gray-500">
                    Shipping
                  </span>

                  <span>
                    Calculated at checkout
                  </span>
                </div>

                <div className="flex justify-between items-center border-t border-gray-300 pt-5 mb-7">
                  <span className="font-medium">
                    Estimated total
                  </span>

                  <span className="text-xl font-primary">
                    {formatRupiah(cartSubtotal)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => navigate("/checkout")}
                  className="w-full bg-[#284d3b] text-white py-4 text-sm hover:bg-[#1d3c2d] transition"
                >
                  Proceed to Checkout →
                </button>

                <p className="text-[10px] text-gray-500 text-center mt-5 leading-5">
                  Shipping fee will be confirmed after your order.
                </p>
              </aside>

            </div>
          )}

        </div>
      </main>

      <Footer />
    </>
  );
}
