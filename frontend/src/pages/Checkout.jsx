import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CheckCircle2 } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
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


export default function Checkout() {
  const { lines, total, clear } = useCart();
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "" });
  const [done, setDone] = useState(null);
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!form.phone.trim() || !form.address) return toast.error("Phone and address are required");
    setBusy(true);
    try {
      const items = lines.map(({ item_id, name, price, quantity, options }) => ({ item_id, name, price, quantity, options }));
      const { data } = await api.post("/orders", { ...form, items });
      setDone(data.order);
      clear();
    } catch {
      toast.error("Could not place order. Please try again.");
    } finally { setBusy(false); }
  };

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
      <Dialog open={!!done} onOpenChange={(o) => { if (!o) nav("/"); }}>
        <DialogContent className="text-center bg-paper" data-testid="order-success">
          <CheckCircle2 className="w-16 h-16 mx-auto text-green-600" />
          <DialogTitle className="font-display font-extrabold text-3xl text-center">We are not taking orders now. But hold tight! We will be live soon! Sign up for exclusive offers!</DialogTitle>
          {/*<DialogDescription className="text-center">
            {done && `Order #${done.id.slice(0, 8)} for ${inr(done.total)}. We'll call you on ${done.phone} to confirm delivery.`}
          </DialogDescription>*/}
          <button onClick={() => nav("/")} className="mt-2 bg-brand text-ink font-semibold py-3 rounded-full hover:bg-brand-dark transition-colors" data-testid="order-success-continue">Sign up for exclusive early bird offers</button>
        </DialogContent>
      </Dialog>
    </main>
  );
}
