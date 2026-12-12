import { Link } from "react-router-dom";
import { ShoppingCart, Truck } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useWaitlist } from "@/context/WaitlistContext";
import { CartSheet } from "@/components/CartSheet";
import { WaitlistDialog } from "@/components/WaitlistDialog";

export const Header = () => {
  const { count, setOpen } = useCart();
  const { setOpen: setWaitlistOpen } = useWaitlist();
  return (
    <>
      <div className="bg-ink text-white text-xs py-2 text-center tracking-wide" data-testid="top-strip">
        <Truck className="inline w-3.5 h-3.5 mr-2 text-brand" />
        Delivery of construction materials to you within a day
      </div>
      <header className="sticky top-0 z-40 bg-brand text-ink border-b border-[#E0A800] shadow-sm">
        <div className="max-w-7xl mx-auto px-5 md:px-8 h-20 md:h-24 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2" data-testid="logo-link">
		  <img
			src="/pingu.webp"
			alt="Pingu logo"
			className="w-20 h-20 object-contain"
			/>
            <span className="font-display font-extrabold text-3xl md:text-4xl tracking-tight">PINGU</span>
          </Link>
          <nav className="flex items-center gap-6 text-sm md:text-base font-semibold">
            <a href="/#categories" className="hidden sm:inline hover:opacity-70 transition-colors" data-testid="nav-categories">Categories</a>
            <a href="/#how" className="hidden sm:inline hover:opacity-70 transition-opacity" data-testid="nav-how">How it works</a>
            <a href="/#about" className="hidden sm:inline hover:opacity-70 transition-opacity" data-testid="nav-about">About</a>
            <a href="/#locations" className="hidden sm:inline hover:opacity-70 transition-opacity" data-testid="nav-locations">Locations</a>
            <button type="button" onClick={() => setWaitlistOpen(true)} className="inline-flex items-center bg-white text-ink px-3 md:px-4 py-2 rounded-full text-xs md:text-sm font-bold hover:opacity-90 transition-colors whitespace-nowrap" data-testid="header-waitlist-button">Join the Waitlist</button>
            <button onClick={() => setOpen(true)} className="relative flex items-center gap-2 bg-ink text-white px-4 py-2 rounded-full hover:opacity-90 transition-colors" data-testid="header-cart-button">
              <ShoppingCart className="w-4 h-4" /> Cart
              <span className="bg-brand text-ink text-xs font-bold rounded-full px-2 py-0.5" data-testid="cart-count">{count}</span>
            </button>
          </nav>
        </div>
      </header>
      <CartSheet />
      <WaitlistDialog />
    </>
  );
};
