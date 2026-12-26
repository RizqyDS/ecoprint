import { useContext, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiHeart,
  FiShoppingBag,
  FiTrash2,
} from "react-icons/fi";

import Navbar from "../../components/client/Navbar";
import Footer from "../../components/client/Footer";
import Topbar from "../../components/client/Topbar";

import { useCart } from "../../context/useCart";
import { WishlistContext } from "../../context/wishlistContext";

const formatRupiah = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value || 0);

export default function Wishlist() {
  const {
    wishlistItems,
    wishlistCount,
    loading,
    removeFromWishlist,
  } = useContext(WishlistContext);

  const { addToCart } = useCart();

  const [removingId, setRemovingId] = useState(null);
  const [addingId, setAddingId] = useState(null);
  const [error, setError] = useState("");

  const getProductImage = (product) =>
    product.image_url ||
    (Array.isArray(product.image_gallery)
      ? product.image_gallery[0]?.url ||
        product.image_gallery[0]
      : product.image) ||
    "/placeholder.png";

  // Remove product from wishlist
  const handleRemove = async (productId) => {
    setError("");
    setRemovingId(productId);

    try {
      await removeFromWishlist(productId);
    } catch (error) {
      setError(error.message || "Unable to remove product.");
    } finally {
      setRemovingId(null);
    }
  };

  // Add product to cart
  const handleAddToCart = (product) => {
    setError("");

    if (Number(product.stock) <= 0) {
      setError(`${product.name} is currently out of stock.`);
      return;
    }

    setAddingId(product.id);

    try {
      addToCart(product, 1);
    } catch (error) {
      setError(error.message || "Unable to add product to cart.");
    } finally {
      setAddingId(null);
    }
  };

  return (
    <>
      <Topbar />
      <Navbar />

      <main className="bg-[#fffefa] min-h-screen px-5 md:px-12 lg:px-20 py-16">
        <div className="max-w-7xl mx-auto">

          {/* PAGE HEADER */}
          <div className="mb-12">
            <p className="text-xs uppercase tracking-[0.2em] text-green-800 mb-3">
              Your favorites
            </p>

            <h1 className="text-4xl md:text-5xl font-primary">
              My Wishlist
            </h1>

            <p className="text-sm text-gray-500 mt-3">
              {wishlistCount}{" "}
              {wishlistCount === 1 ? "piece" : "pieces"} saved
              for later.
            </p>
          </div>

          {/* ERROR MESSAGE */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
              {error}
            </div>
          )}

          {/* LOADING */}
          {loading ? (
            <div className="text-center py-24 border-t border-gray-200">
              <div className="w-8 h-8 border-2 border-[#284d3b] border-t-transparent rounded-full animate-spin mx-auto mb-5" />

              <p className="text-sm text-gray-500">
                Loading your wishlist...
              </p>
            </div>
          ) : wishlistItems.length === 0 ? (

            /* EMPTY WISHLIST */
            <div className="text-center py-24 border-t border-gray-200">
              <FiHeart className="mx-auto text-4xl text-gray-400 mb-5" />

              <h2 className="text-2xl font-primary mb-3">
                Your wishlist is empty.
              </h2>

              <p className="text-sm text-gray-500 mb-8">
                Save the pieces you love and find them here later.
              </p>

              <Link
                to="/products"
                className="inline-block bg-[#284d3b] text-white px-8 py-4 text-sm hover:bg-[#1d3c2d] transition"
              >
                Explore Products
              </Link>
            </div>
          ) : (

            /* WISHLIST PRODUCTS */
            <div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-12">

                {wishlistItems.map((product) => {
                  const image = getProductImage(product);
                  const isOutOfStock = Number(product.stock) <= 0;

                  return (
                    <div
                      key={product.id}
                      className="group flex flex-col"
                    >
                      {/* PRODUCT IMAGE */}
                      <div className="relative overflow-hidden rounded-2xl bg-[#ebe7dc]">

                        <Link to={`/products/${product.id}`}>
                          <img
                            src={image}
                            alt={product.name}
                            className="w-full aspect-[4/5] object-cover transition duration-500 group-hover:scale-105"
                          />
                        </Link>

                        {/* REMOVE BUTTON */}
                        <button
                          type="button"
                          onClick={() => handleRemove(product.id)}
                          disabled={removingId === product.id}
                          aria-label={`Remove ${product.name} from wishlist`}
                          className="absolute top-3 right-3 w-10 h-10 rounded-full bg-white/95 flex items-center justify-center text-red-500 hover:bg-red-50 transition disabled:opacity-50"
                        >
                          {removingId === product.id ? (
                            <span className="w-4 h-4 border-2 border-red-500 border-t-transparent rounded-full animate-spin" />
                          ) : (
                            <FiTrash2 size={17} />
                          )}
                        </button>

                        {/* STOCK BADGE */}
                        {isOutOfStock && (
                          <div className="absolute bottom-3 left-3 bg-black/70 text-white px-3 py-2 text-[10px] uppercase tracking-wider">
                            Out of Stock
                          </div>
                        )}
                      </div>

                      {/* PRODUCT INFORMATION */}
                      <div className="pt-5 flex flex-col flex-1">

                        <Link
                          to={`/products/${product.id}`}
                          className="hover:text-green-800 transition"
                        >
                          <h2 className="font-primary text-lg leading-snug">
                            {product.name}
                          </h2>
                        </Link>

                        <p className="text-xs text-gray-500 mt-2 capitalize">
                          {product.material || "Botanical product"}
                        </p>

                        <p className="text-sm font-medium mt-3">
                          {formatRupiah(product.price)}
                        </p>

                        <p className="text-xs text-gray-400 mt-2">
                          {isOutOfStock
                            ? "Currently unavailable"
                            : `Stock: ${product.stock}`}
                        </p>

                        {/* ADD TO CART */}
                        <button
                          type="button"
                          onClick={() => handleAddToCart(product)}
                          disabled={
                            isOutOfStock ||
                            addingId === product.id
                          }
                          className="w-full mt-5 flex items-center justify-center gap-2 bg-[#284d3b] text-white py-3 px-4 text-xs uppercase tracking-wider hover:bg-[#1d3c2d] transition disabled:bg-gray-300 disabled:text-gray-500 disabled:cursor-not-allowed"
                        >
                          <FiShoppingBag size={15} />

                          {addingId === product.id
                            ? "Adding..."
                            : isOutOfStock
                              ? "Out of Stock"
                              : "Add to Bag"}
                        </button>

                      </div>
                    </div>
                  );
                })}

              </div>

              {/* CONTINUE SHOPPING */}
              <div className="mt-16 pt-8 border-t border-gray-200">
                <Link
                  to="/products"
                  className="inline-block text-sm text-green-900 border-b border-green-900 pb-1"
                >
                  ← Continue shopping
                </Link>
              </div>
            </div>
          )}

        </div>
      </main>

      <Footer />
    </>
  );
}