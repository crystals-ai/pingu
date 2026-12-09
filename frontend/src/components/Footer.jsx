import { Link } from "react-router-dom";

export const Footer = () => (
  <footer className="bg-ink text-white/70 mt-24">
    <div className="max-w-7xl mx-auto px-5 md:px-8 py-12 flex flex-col md:flex-row justify-between gap-6 text-sm">
      <div>
        <p className="font-display font-extrabold text-white text-xl">BEARCAT</p>
        <p className="mt-2 max-w-sm">Construction materials delivered to your site in 1 day. Genuine brands, fair prices.</p>
      </div>
      <div className="flex gap-8">
        <a href="/#categories" className="hover:text-white">Categories</a>
        <Link to="/checkout" className="hover:text-white">Checkout</Link>
        <Link to="/admin" className="hover:text-white" data-testid="footer-admin-link">Admin</Link>
      </div>
    </div>
    <p className="text-center text-xs py-4 border-t border-white/10">© {new Date().getFullYear()} Bearcat</p>
  </footer>
);
