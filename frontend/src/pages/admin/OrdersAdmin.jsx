import { useEffect, useState } from "react";
import { inr } from "@/lib/api";

export const OrdersAdmin = ({ client }) => {
  const [orders, setOrders] = useState([]);
  useEffect(() => { client.get("/admin/orders").then((r) => setOrders(r.data)); }, []); // eslint-disable-line
  return (
    <div className="space-y-3 mt-6" data-testid="orders-list">
      {orders.length === 0 && <p className="text-muted">No orders yet.</p>}
      {orders.map((o) => (
        <div key={o.id} className="bg-white border border-line rounded-xl p-4 text-sm" data-testid={`order-${o.id}`}>
          <div className="flex justify-between font-semibold">
            <span>#{o.id.slice(0, 8)} · {o.name || "—"} · {o.phone}</span>
            <span>{inr(o.total)}</span>
          </div>
          <p className="text-muted mt-1">{o.address} {o.email && `· ${o.email}`} · {new Date(o.created_at).toLocaleString()}</p>
          <ul className="mt-2 list-disc pl-5">
            {o.items.map((l, i) => <li key={i}>{l.name} ({Object.values(l.options).join(", ")}) × {l.quantity}</li>)}
          </ul>
        </div>
      ))}
    </div>
  );
};
