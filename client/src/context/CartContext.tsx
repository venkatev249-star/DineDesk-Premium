import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { apiRequest, type ApiCart } from "@/lib/api";
import { useAuth } from "./AuthContext";

const EMPTY_CART: ApiCart = {
  items: [],
  itemCount: 0,
  subtotalCents: 0,
  taxCents: 0,
  totalCents: 0,
};

interface CartContextValue {
  cart: ApiCart;
  loading: boolean;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  refreshCart: () => Promise<void>;
  addItem: (foodItemId: number, quantity?: number, specialNotes?: string) => Promise<void>;
  updateQuantity: (cartItemId: number, quantity: number) => Promise<void>;
  removeItem: (cartItemId: number) => Promise<void>;
  clearCart: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [cart, setCart] = useState<ApiCart>(EMPTY_CART);
  const [loading, setLoading] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const refreshCart = useCallback(async () => {
    try {
      const data = await apiRequest<ApiCart>("/api/cart");
      setCart(data);
    } catch {
      // Keep current cart snapshot if transiently unreachable
    }
  }, []);

  useEffect(() => {
    refreshCart();
  }, [refreshCart, user?.id]);

  const addItem = useCallback(
    async (foodItemId: number, quantity = 1, specialNotes = "") => {
      setLoading(true);
      try {
        const data = await apiRequest<ApiCart>("/api/cart/items", {
          method: "POST",
          body: JSON.stringify({ foodItemId, quantity, specialNotes }),
        });
        setCart(data);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const updateQuantity = useCallback(async (cartItemId: number, quantity: number) => {
    setLoading(true);
    try {
      const data = await apiRequest<ApiCart>(`/api/cart/items/${cartItemId}`, {
        method: "PATCH",
        body: JSON.stringify({ quantity }),
      });
      setCart(data);
    } finally {
      setLoading(false);
    }
  }, []);

  const removeItem = useCallback(async (cartItemId: number) => {
    setLoading(true);
    try {
      const data = await apiRequest<ApiCart>(`/api/cart/items/${cartItemId}`, {
        method: "DELETE",
      });
      setCart(data);
    } finally {
      setLoading(false);
    }
  }, []);

  const clearCart = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest<ApiCart>("/api/cart", { method: "DELETE" });
      setCart(data);
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        drawerOpen,
        openDrawer: () => setDrawerOpen(true),
        closeDrawer: () => setDrawerOpen(false),
        refreshCart,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
