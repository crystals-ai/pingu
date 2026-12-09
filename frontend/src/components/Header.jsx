import { Link } from "react-router-dom";
import { ShoppingCart, Truck } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { CartSheet } from "@/components/CartSheet";

export const Header = () => {
  const { count, setOpen } = useCart();
  return (
    <>
      <div className="bg-ink text-white text-xs py-2 text-center tracking-wide" data-testid="top-strip">
        <Truck className="inline w-3.5 h-3.5 mr-2 text-brand" />
        Next-day delivery of construction materials to your site
      </div>
      <header className="sticky top-0 z-40 bg-paper/85 backdrop-blur-lg border-b border-line">
        <div className="max-w-7xl mx-auto px-5 md:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2" data-testid="logo-link">
            <span className="w-8 h-8 bg-brand rounded-md grid place-items-center font-display font-black text-ink">B</span>
            <span className="font-display font-extrabold text-xl tracking-tight">BEARCAT</span>
          </Link>
          <nav className="flex items-center gap-6 text-sm">
            <a href="/#categories" className="hidden sm:inline hover:text-brand-dark transition-colors" data-testid="nav-categories">Categories</a>
            <a href="/#how" className="hidden sm:inline hover:text-brand-dark transition-colors" data-testid="nav-how">How it works</a>
            <button onClick={() => setOpen(true)} className="relative flex items-center gap-2 bg-ink text-white px-4 py-2 rounded-full hover:bg-black transition-colors" data-testid="header-cart-button">
              <ShoppingCart className="w-4 h-4" /> Cart
              <span className="bg-brand text-ink text-xs font-bold rounded-full px-2 py-0.5" data-testid="cart-count">{count}</span>
            </button>
          </nav>
        </div>
      </header>
      <CartSheet />
    </>
  );
};
