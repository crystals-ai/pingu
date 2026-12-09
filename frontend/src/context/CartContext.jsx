import { createContext, useContext, useEffect, useState } from "react";
import { toast } from "sonner";
import { finalPrice } from "@/lib/api";

const CartCtx = createContext(null);
export const useCart = () => useContext(CartCtx);

export const CartProvider = ({ children }) => {
  const [lines, setLines] = useState(() => JSON.parse(localStorage.getItem("bearcat_cart") || "[]"));
  const [open, setOpen] = useState(false);

  useEffect(() => localStorage.setItem("bearcat_cart", JSON.stringify(lines)), [lines]);

  const add = (item, options, quantity = 1) => {
    const key = item.id + JSON.stringify(options);
    setLines((prev) => {
      const found = prev.find((l) => l.key === key);
      if (found) return prev.map((l) => (l.key === key ? { ...l, quantity: l.quantity + quantity } : l));
      return [...prev, { key, item_id: item.id, name: item.name, image: item.images?.[0], price: finalPrice(item), options, quantity }];
    });
    toast.success(`${item.name} added to cart`);
  };
  const setQty = (key, q) =>
    setLines((prev) => (q < 1 ? prev.filter((l) => l.key !== key) : prev.map((l) => (l.key === key ? { ...l, quantity: q } : l))));
  const clear = () => setLines([]);
  const count = lines.reduce((s, l) => s + l.quantity, 0);
  const total = lines.reduce((s, l) => s + l.quantity * l.price, 0);

  return (
    <CartCtx.Provider value={{ lines, add, setQty, clear, count, total, open, setOpen }}>
      {children}
    </CartCtx.Provider>
  );
};
