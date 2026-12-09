import { inr } from "@/lib/api";

export const Price = ({ item, big }) => (
  <div className="flex items-baseline gap-2" data-testid="item-price">
    <span className={`font-display font-bold ${big ? "text-3xl" : "text-lg"}`} data-testid="item-final-price">
      {inr(item.discount_price ?? item.price)}
    </span>
    {item.discount_price != null && (
      <span className={`line-through text-muted ${big ? "text-lg" : "text-sm"}`} data-testid="item-original-price">{inr(item.price)}</span>
    )}
  </div>
);
