import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Minus, Plus, Truck } from "lucide-react";
import { api, defaultOptions } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { Price } from "@/components/Price";

export default function ItemPage() {
  const { id } = useParams();
  const { add } = useCart();
  const [item, setItem] = useState(null);
  const [img, setImg] = useState(0);
  const [opts, setOpts] = useState({});
  const [qty, setQty] = useState(1);
  useEffect(() => {
    api.get(`/items/${id}`).then((r) => { setItem(r.data); setOpts(defaultOptions(r.data)); setImg(0); });
  }, [id]);
  if (!item) return <main className="max-w-7xl mx-auto px-8 pt-16 text-muted">Loading…</main>;

  return (
    <main className="max-w-7xl mx-auto px-5 md:px-8 pt-10 grid lg:grid-cols-2 gap-10 lg:gap-16">
      <div>
        <img src={item.images[img]} alt={item.name} className="w-full aspect-square object-cover rounded-2xl bg-stone-100" data-testid="item-main-image" />
        {item.images.length > 1 && (
          <div className="flex gap-3 mt-4">
            {item.images.map((src, i) => (
              <button key={src + i} onClick={() => setImg(i)} className={`w-20 h-20 rounded-lg overflow-hidden border-2 ${i === img ? "border-brand" : "border-transparent"}`} data-testid={`item-thumb-${i}`}>
                <img src={src} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div>
        <p className="text-sm text-muted"><Link to="/" className="hover:underline">Home</Link> / <Link to={`/category/${item.category_id}`} className="hover:underline">Category</Link></p>
        <p className="text-xs uppercase tracking-widest text-muted mt-6">{item.brand}</p>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl mt-2 tracking-tight" data-testid="item-title">{item.name}</h1>
        <div className="mt-5"><Price item={item} big /></div>
        <p className="text-sm text-muted mt-1">per {item.unit} · inclusive of taxes</p>

        {item.attributes.map((a) => (
          <div key={a.name} className="mt-7" data-testid={`attr-${a.name.toLowerCase()}`}>
            <p className="text-sm font-semibold">{a.name}: <span className="font-normal text-muted">{opts[a.name]}</span></p>
            <div className="flex flex-wrap gap-2 mt-3">
              {a.options.map((o) => (
                <button key={o} onClick={() => setOpts({ ...opts, [a.name]: o })}
                  className={`px-4 py-2 text-sm rounded-full border transition-colors ${opts[a.name] === o ? "bg-ink text-white border-ink" : "border-line hover:border-ink"}`}
                  data-testid={`attr-option-${a.name.toLowerCase()}-${o.toLowerCase().replace(/\W+/g, "-")}`}>{o}</button>
              ))}
            </div>
          </div>
        ))}

        <div className="flex items-center gap-4 mt-8">
          <div className="flex items-center border border-line rounded-full">
            <button onClick={() => setQty(Math.max(1, qty - 1))} className="w-11 h-11 grid place-items-center" data-testid="item-qty-minus"><Minus className="w-4 h-4" /></button>
            <span className="w-8 text-center font-semibold" data-testid="item-qty">{qty}</span>
            <button onClick={() => setQty(qty + 1)} className="w-11 h-11 grid place-items-center" data-testid="item-qty-plus"><Plus className="w-4 h-4" /></button>
          </div>
          <button onClick={() => add(item, opts, qty)} className="flex-1 bg-brand text-ink font-semibold py-3 rounded-full hover:bg-brand-dark transition-colors" data-testid="item-add-to-cart">Add to cart</button>
        </div>
        <div className="flex items-center gap-3 mt-6 text-sm bg-white border border-line rounded-xl p-4">
          <Truck className="w-5 h-5 text-brand-dark" /> Order now and get it delivered to your site in 1 day.
        </div>
        {item.description && <p className="mt-8 text-muted leading-relaxed" data-testid="item-description">{item.description}</p>}
      </div>
    </main>
  );
}
