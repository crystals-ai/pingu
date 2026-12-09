import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { api, inr } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const ADDRESSES = [
  "DD-12, Sector 1, Salt Lake, Kolkata 700064",
  "BF-148, Sector 1, Salt Lake, Kolkata 700064",
  "Action Area 1, New Town, Kolkata 700156",
  "Street 302, Action Area 2, New Town, Kolkata 700157",
  "Chinar Park, Rajarhat Main Road, Kolkata 700136",
  "Near City Centre 2, Chinar Park, Kolkata 700157",
];

const waLink = (num, o) => {
  const lines = o.items.map((l) => `• ${l.name} ${Object.values(l.options).join("/")} x${l.quantity} = ${inr(l.price * l.quantity)}`).join("\n");
  const text = `New Bearcat order #${o.id.slice(0, 8)}\nName: ${o.name || "-"}\nPhone: ${o.phone}\nEmail: ${o.email || "-"}\nAddress: ${o.address}\n\n${lines}\n\nTotal: ${inr(o.total)}`;
  return `https://wa.me/${num}?text=${encodeURIComponent(text)}`;
};

export default function Checkout() {
  const { lines, total, clear } = useCart();
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "" });
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.phone.trim() || !form.address) return toast.error("Phone and address are required");
    setBusy(true);
    try {
      const items = lines.map(({ item_id, name, price, quantity, options }) => ({ item_id, name, price, quantity, options }));
      const { data } = await api.post("/orders", { ...form, items });
      const link = waLink(data.whatsapp_number, data.order);
      setDone({ order: data.order, link });
      clear();
      window.open(link, "_blank");
    } catch {
      toast.error("Could not place order. Please try again.");
    } finally { setBusy(false); }
  };

  if (done) return (
    <main className="max-w-xl mx-auto px-5 pt-20 text-center fade-up" data-testid="order-success">
      <CheckCircle2 className="w-16 h-16 mx-auto text-green-600" />
      <h1 className="font-display font-extrabold text-4xl mt-6">Order booked!</h1>
      <p className="text-muted mt-3">Order #{done.order.id.slice(0, 8)} for {inr(done.order.total)}. We'll call you on {done.order.phone} to confirm delivery.</p>
      <a href={done.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 mt-8 bg-green-600 text-white px-6 py-3 rounded-full font-semibold hover:bg-green-700 transition-colors" data-testid="whatsapp-send-button">
        <MessageCircle className="w-4 h-4" /> Send order on WhatsApp
      </a>
      <div className="mt-6"><Link to="/" className="underline text-sm" data-testid="back-home-link">Continue shopping</Link></div>
    </main>
  );

  return (
    <main className="max-w-6xl mx-auto px-5 md:px-8 pt-10 grid lg:grid-cols-5 gap-10">
      <form onSubmit={submit} className="lg:col-span-3 space-y-5" data-testid="checkout-form">
        <h1 className="font-display font-extrabold text-4xl tracking-tight">Checkout</h1>
        <div><Label>Name</Label><Input value={form.name} onChange={set("name")} className="mt-2 bg-white" data-testid="checkout-name" /></div>
        <div><Label>Phone *</Label><Input required type="tel" value={form.phone} onChange={set("phone")} className="mt-2 bg-white" data-testid="checkout-phone" /></div>
        <div><Label>Email</Label><Input type="email" value={form.email} onChange={set("email")} className="mt-2 bg-white" data-testid="checkout-email" /></div>
        <div>
          <Label>Delivery address *</Label>
          <Select value={form.address} onValueChange={(v) => setForm({ ...form, address: v })}>
            <SelectTrigger className="mt-2 bg-white" data-testid="checkout-address"><SelectValue placeholder="Select address" /></SelectTrigger>
            <SelectContent>
              {ADDRESSES.map((a, i) => <SelectItem key={a} value={a} data-testid={`address-option-${i}`}>{a}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <button disabled={busy || !lines.length} className="w-full bg-brand text-ink font-semibold py-3.5 rounded-full hover:bg-brand-dark disabled:opacity-40 transition-colors" data-testid="checkout-submit">
          {busy ? "Placing order…" : `Place order · ${inr(total)}`}
        </button>
      </form>
      <aside className="lg:col-span-2 bg-white border border-line rounded-2xl p-6 h-fit" data-testid="order-summary">
        <p className="font-display font-bold text-xl">Order summary</p>
        {lines.length === 0 && <p className="text-muted text-sm mt-4">Cart is empty. <Link to="/" className="underline">Shop now</Link></p>}
        {lines.map((l) => (
          <div key={l.key} className="flex justify-between text-sm mt-4 gap-4">
            <span>{l.name} <span className="text-muted">× {l.quantity}</span><br /><span className="text-xs text-muted">{Object.values(l.options).join(" · ")}</span></span>
            <span className="font-semibold">{inr(l.price * l.quantity)}</span>
          </div>
        ))}
        <div className="flex justify-between font-bold border-t border-line mt-5 pt-4"><span>Total</span><span data-testid="summary-total">{inr(total)}</span></div>
      </aside>
    </main>
  );
}
