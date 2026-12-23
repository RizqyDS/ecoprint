import { useEffect, useState } from "react";
import { CartContext } from "./cartContext";

const CART_STORAGE_KEY = "arkaz-cart";

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      return savedCart ? JSON.parse(savedCart) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        CART_STORAGE_KEY,
        JSON.stringify(cartItems)
      );
    } catch (error) {
      console.error("Failed to save cart:", error);
    }
  }, [cartItems]);

  const addToCart = (product, quantity = 1) => {
    setCartItems((prev) => {
      const existingItem = prev.find(
        (item) => String(item.id) === String(product.id)
      );

      if (existingItem) {
        return prev.map((item) =>
          String(item.id) === String(product.id)
            ? {
                ...item,
                quantity: Math.min(
                  Number(product.stock),
                  item.quantity + quantity
                ),
              }
            : item
        );
      }

      return [
        ...prev,
        {
          ...product,
          quantity: Math.min(Number(product.stock), quantity),
        },
      ];
    });
  };

  const updateQuantity = (productId, quantity) => {
    setCartItems((prev) =>
      prev.map((item) =>
        String(item.id) === String(productId)
          ? {
              ...item,
              quantity: Math.max(
                1,
                Math.min(Number(item.stock), Number(quantity))
              ),
            }
          : item
      )
    );
  };

  const removeFromCart = (productId) => {
    setCartItems((prev) =>
      prev.filter(
        (item) => String(item.id) !== String(productId)
      )
    );
  };

  const clearCart = () => {
    setCartItems([]);
    localStorage.setItem(CART_STORAGE_KEY, "[]");
  };

  const cartCount = cartItems.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartSubtotal = cartItems.reduce(
    (total, item) =>
      total + Number(item.price || 0) * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCount,
        cartSubtotal,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
