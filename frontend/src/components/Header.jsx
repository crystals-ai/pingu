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
      <header className="sticky top-0 z-40 bg-brand text-ink border-b border-[#E0A800] shadow-sm">
        <div className="max-w-7xl mx-auto px-5 md:px-8 h-20 md:h-24 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2" data-testid="logo-link">
            <span className="w-11 h-11 bg-ink rounded-lg grid place-items-center font-display font-black text-2xl text-brand">B</span>
            <span className="font-display font-extrabold text-3xl md:text-4xl tracking-tight">BEARCAT</span>
          </Link>
          <nav className="flex items-center gap-6 text-sm md:text-base font-semibold">
            <a href="/#categories" className="hidden sm:inline hover:opacity-70 transition-colors" data-testid="nav-categories">Categories</a>
            <a href="/#how" className="hidden sm:inline hover:opacity-70 transition-opacity" data-testid="nav-how">How it works</a>
            <a href="/#about" className="hidden sm:inline hover:opacity-70 transition-opacity" data-testid="nav-about">About</a>
            <a href="/#locations" className="hidden sm:inline hover:opacity-70 transition-opacity" data-testid="nav-locations">Locations</a>
            <button onClick={() => setOpen(true)} className="relative flex items-center gap-2 bg-ink text-white px-4 py-2 rounded-full hover:opacity-90 transition-colors" data-testid="header-cart-button">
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
