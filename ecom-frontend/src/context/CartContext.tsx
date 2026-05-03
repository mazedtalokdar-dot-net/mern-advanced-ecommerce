import { createContext, useState, useContext, ReactNode } from "react";
import type { ICartItem } from "../types/types";
import { useNotification } from "./NotificationContext";

interface CartContextType {
  cart: ICartItem[];
  addToCart: (item: ICartItem) => void;
  removeFromCart: (sku: string) => void;
  increaseQuantity: (sku: string) => void;
  decreaseQuantity: (sku: string) => void;
  clearCart: () => void; // <--- ADD THIS LINE!
  cartTotal: number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [cart, setCart] = useState<ICartItem[]>([]);

  // 2. Initialize the hook
  const { notify } = useNotification();

  const addToCart = (newItem: ICartItem) => {
    setCart((prevCart) => {
      const existingItem = prevCart.find((item) => item.sku === newItem.sku);
      if (existingItem) {
        if (existingItem.quantity >= newItem.stock) {
          // 3. REPLACED THE ALERT! Trigger a red error notification
          notify(
            `Cannot add more. Only ${newItem.stock} left in stock!`,
            "error",
          );
          return prevCart;
        }
        return prevCart.map((item) =>
          item.sku === newItem.sku
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        );
      }
      return [...prevCart, newItem];
    });
  };

  const removeFromCart = (sku: string) => {
    setCart((prevCart) => prevCart.filter((item) => item.sku !== sku));
  };

  // NEW: Increase quantity (maxed out by stock)
  const increaseQuantity = (sku: string) => {
    setCart((prevCart) =>
      prevCart.map((item) => {
        if (item.sku === sku && item.quantity < item.stock) {
          return { ...item, quantity: item.quantity + 1 };
        }
        return item;
      }),
    );
  };

  // NEW: Decrease quantity (minimum of 1)
  const decreaseQuantity = (sku: string) => {
    setCart((prevCart) =>
      prevCart.map((item) => {
        if (item.sku === sku && item.quantity > 1) {
          return { ...item, quantity: item.quantity - 1 };
        }
        return item;
      }),
    );
  };
  // ... your existing increase/decrease functions

  // ADD THIS FUNCTION!
  const clearCart = () => {
    setCart([]);
  };

  const cartTotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );

  return (
    // ADD clearCart to the value list here!
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        increaseQuantity,
        decreaseQuantity,
        clearCart,
        cartTotal,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};
