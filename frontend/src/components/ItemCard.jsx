import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { inr, defaultOptions } from "@/lib/api";
import { Price } from "@/components/Price";

export const ItemCard = ({ item }) => {
  const { add } = useCart();
  const off = item.discount_price ? Math.round((1 - item.discount_price / item.price) * 100) : 0;
  return (
    <div className="group bg-white border border-line rounded-xl overflow-hidden flex flex-col hover:-translate-y-1 hover:shadow-xl transition-[transform,box-shadow] duration-300" data-testid={`item-card-${item.id}`}>
      <Link to={`/item/${item.id}`} className="relative aspect-[4/3] overflow-hidden bg-stone-100" data-testid="item-card-link">
		<img
		src={item.images?.[0]}
		alt={item.name}
		loading="lazy"
		decoding="async"
		className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
		/>
        {off > 0 && <span className="absolute top-3 left-3 bg-brand text-ink text-xs font-bold px-2 py-1 rounded">{off}% OFF</span>}
      </Link>
      <div className="p-4 flex flex-col flex-1">
        <p className="text-[11px] uppercase tracking-widest text-muted">{item.brand}</p>
        <Link to={`/item/${item.id}`} className="font-semibold leading-snug mt-1 hover:underline">{item.name}</Link>
        <p className="text-xs text-muted mt-1">per {item.unit}</p>
        <div className="mt-auto pt-4 flex items-end justify-between">
          <Price item={item} />
          <button onClick={() => add(item, defaultOptions(item))} aria-label={`Add ${inr(item.price)}`}
            className="w-10 h-10 rounded-full bg-ink text-white grid place-items-center hover:bg-brand hover:text-ink transition-colors" data-testid={`add-to-cart-${item.id}`}>
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
