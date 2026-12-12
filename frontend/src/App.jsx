import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { CartProvider } from "@/context/CartContext";
import { WaitlistProvider } from "@/context/WaitlistContext";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import Home from "@/pages/Home";
import CategoryPage from "@/pages/CategoryPage";
import ItemPage from "@/pages/ItemPage";
import Checkout from "@/pages/Checkout";
import Admin from "@/pages/Admin";

function App() {
  return (
    <BrowserRouter>
      <CartProvider>
        <WaitlistProvider>
          <div className="min-h-screen bg-paper text-ink font-body">
            <Header />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/category/:id" element={<CategoryPage />} />
              <Route path="/item/:id" element={<ItemPage />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/admin" element={<Admin />} />
            </Routes>
            <Footer />
          </div>
          <Toaster position="bottom-right" />
        </WaitlistProvider>
      </CartProvider>
    </BrowserRouter>
  );
}

export default App;
