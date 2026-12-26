import { useCallback, useEffect, useState } from "react";
import { WishlistContext } from "./wishlistContext";
import { useAuth } from "./useAuth";

const API_URL = "http://localhost:5001/api";

export function WishlistProvider({ children }) {
  const { user, token, loading: authLoading } = useAuth();

  const [wishlistItems, setWishlistItems] = useState([]);
  const [loading, setLoading] = useState(false);

  // Reset wishlist when customer session changes
  useEffect(() => {
    const timeout = setTimeout(() => {
      setWishlistItems([]);
    }, 0);

    return () => clearTimeout(timeout);
  }, [user?.id, token]);

  // Fetch wishlist from backend
  const fetchWishlist = useCallback(async () => {
    if (
      authLoading ||
      !token ||
      !user ||
      user.role !== "customer"
    ) {
      setWishlistItems([]);
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/wishlist`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load wishlist."
        );
      }

      setWishlistItems(data.wishlist || []);
    } catch (error) {
      console.error("Fetch wishlist error:", error);
    } finally {
      setLoading(false);
    }
  }, [authLoading, token, user]);

  // Automatically load wishlist after authentication
  useEffect(() => {
    if (authLoading) return;

    const timeout = setTimeout(() => {
      fetchWishlist();
    }, 0);

    return () => clearTimeout(timeout);
  }, [authLoading, fetchWishlist]);

  // Check whether a product is in wishlist
  const isFavorite = (productId) => {
    return wishlistItems.some(
      (item) => String(item.id) === String(productId)
    );
  };

  // Add product to wishlist
  const addToWishlist = async (productId) => {
    if (!token || user?.role !== "customer") {
      throw new Error("Please login as a customer first.");
    }

    const response = await fetch(`${API_URL}/wishlist`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        product_id: productId,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Unable to add product to wishlist."
      );
    }

    await fetchWishlist();

    return data;
  };

  // Remove product from wishlist
  const removeFromWishlist = async (productId) => {
    if (!token || user?.role !== "customer") {
      throw new Error("Please login as a customer first.");
    }

    const response = await fetch(
      `${API_URL}/wishlist/${productId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Unable to remove product from wishlist."
      );
    }

    setWishlistItems((prev) =>
      prev.filter(
        (item) => String(item.id) !== String(productId)
      )
    );

    return data;
  };

  // Toggle favorite status
  const toggleWishlist = async (productId) => {
    if (isFavorite(productId)) {
      return removeFromWishlist(productId);
    }

    return addToWishlist(productId);
  };

  const wishlistCount = wishlistItems.length;

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        wishlistCount,
        loading,
        isFavorite,
        addToWishlist,
        removeFromWishlist,
        toggleWishlist,
        refreshWishlist: fetchWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}