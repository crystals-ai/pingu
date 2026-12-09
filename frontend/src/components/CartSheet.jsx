import { useNavigate } from "react-router-dom";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useCart } from "@/context/CartContext";
import { inr } from "@/lib/api";

export const CartSheet = () => {
  const { lines, setQty, total, open, setOpen } = useCart();
  const nav = useNavigate();
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent className="w-full sm:max-w-md flex flex-col bg-paper" data-testid="cart-sheet">
        <SheetHeader><SheetTitle className="font-display text-2xl">Your cart</SheetTitle></SheetHeader>
        <div className="flex-1 overflow-y-auto mt-6 space-y-4">
          {lines.length === 0 && <p className="text-muted text-sm" data-testid="cart-empty">Your cart is empty.</p>}
          {lines.map((l) => (
            <div key={l.key} className="flex gap-3 border-b border-line pb-4" data-testid="cart-line">
              <img src={l.image} alt={l.name} className="w-16 h-16 object-cover rounded-md" />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{l.name}</p>
                <p className="text-xs text-muted">{Object.entries(l.options).map(([k, v]) => `${k}: ${v}`).join(" · ")}</p>
                <div className="flex items-center gap-2 mt-2">
                  <button onClick={() => setQty(l.key, l.quantity - 1)} className="w-7 h-7 border border-line rounded grid place-items-center" data-testid="cart-qty-minus">
                    {l.quantity === 1 ? <Trash2 className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
                  </button>
                  <span className="text-sm w-6 text-center" data-testid="cart-qty">{l.quantity}</span>
                  <button onClick={() => setQty(l.key, l.quantity + 1)} className="w-7 h-7 border border-line rounded grid place-items-center" data-testid="cart-qty-plus"><Plus className="w-3.5 h-3.5" /></button>
                </div>
              </div>
              <p className="font-semibold text-sm">{inr(l.price * l.quantity)}</p>
            </div>
          ))}
        </div>
        <div className="border-t border-line pt-4">
          <div className="flex justify-between font-display text-lg font-bold mb-4">
            <span>Total</span><span data-testid="cart-total">{inr(total)}</span>
          </div>
          <button disabled={!lines.length} onClick={() => { setOpen(false); nav("/checkout"); }}
            className="w-full bg-brand text-ink font-semibold py-3 rounded-full hover:bg-brand-dark disabled:opacity-40 transition-colors" data-testid="cart-checkout-button">
            Checkout
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
};
