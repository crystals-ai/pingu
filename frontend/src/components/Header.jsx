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
      <div
        className="bg-ink text-white text-[11px] sm:text-xs py-2 px-3 text-center tracking-wide"
        data-testid="top-strip"
      >
        <Truck className="inline w-3.5 h-3.5 mr-2 text-brand" />
        Delivery of construction materials to you within a day
      </div>

      <header className="sticky top-0 z-40 bg-brand text-ink border-b border-[#E0A800] shadow-sm">
        <div className="max-w-7xl mx-auto h-16 sm:h-20 md:h-24 px-3 sm:px-5 md:px-8 flex items-center justify-between gap-2">
          <Link
            to="/"
            className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink-0"
            data-testid="logo-link"
          >
            <img
              src="/pingu.webp"
              alt="Pingu logo"
              className="w-11 h-11 sm:w-14 sm:h-14 md:w-20 md:h-20 object-contain"
            />
            <span className="font-display font-extrabold text-xl sm:text-2xl md:text-4xl tracking-tight">
              PINGU
            </span>
          </Link>

          <nav className="flex items-center justify-end gap-2 sm:gap-3 md:gap-6 text-sm md:text-base font-semibold min-w-0">
            <div className="hidden lg:flex items-center gap-6">
              <a href="/#categories" className="hover:opacity-70 transition-colors" data-testid="nav-categories">Categories</a>
              <a href="/#how" className="hover:opacity-70 transition-opacity" data-testid="nav-how">How it works</a>
              <a href="/#about" className="hover:opacity-70 transition-opacity" data-testid="nav-about">About</a>
              <a href="/#locations" className="hover:opacity-70 transition-opacity" data-testid="nav-locations">Locations</a>
            </div>

            <a
              href="/#about"
              className="lg:hidden shrink-0 text-xs sm:text-sm font-bold hover:opacity-70 transition-opacity"
              data-testid="nav-about-mobile"
            >
              About
            </a>

            <button
              type="button"
              onClick={() => setWaitlistOpen(true)}
              className="inline-flex shrink-0 items-center justify-center bg-white text-ink px-2.5 sm:px-4 py-2 rounded-full text-[11px] sm:text-sm font-bold hover:opacity-90 transition-colors whitespace-nowrap"
              data-testid="header-waitlist-button"
            >
              <span className="sm:hidden">Join Waitlist</span>
              <span className="hidden sm:inline">Join the Waitlist</span>
            </button>

            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label={`Open cart, ${count} items`}
              className="relative inline-flex shrink-0 items-center justify-center gap-2 bg-ink text-white w-10 h-10 sm:w-auto sm:h-auto sm:px-4 sm:py-2 rounded-full hover:opacity-90 transition-colors"
              data-testid="header-cart-button"
            >
              <ShoppingCart className="w-4 h-4" />
              <span className="hidden sm:inline">Cart</span>
              <span
                className="absolute -top-1 -right-1 sm:static sm:top-auto sm:right-auto bg-brand text-ink text-[10px] sm:text-xs font-bold rounded-full min-w-5 h-5 px-1 inline-flex items-center justify-center"
                data-testid="cart-count"
              >
                {count}
              </span>
            </button>
          </nav>
        </div>
      </header>

      <CartSheet />
      <WaitlistDialog />
    </>
  );
};
