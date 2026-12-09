import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "@/lib/api";
import { ItemCard } from "@/components/ItemCard";

export default function CategoryPage() {
  const { id } = useParams();
  const [cat, setCat] = useState(null);
  const [items, setItems] = useState([]);
  useEffect(() => {
    api.get(`/categories/${id}`).then((r) => setCat(r.data));
    api.get("/items", { params: { category_id: id } }).then((r) => setItems(r.data));
  }, [id]);

  return (
    <main className="max-w-7xl mx-auto px-5 md:px-8 pt-10">
      <p className="text-sm text-muted"><Link to="/" className="hover:underline">Home</Link> / {cat?.name}</p>
      <h1 className="font-display font-extrabold text-4xl sm:text-5xl mt-4 tracking-tight" data-testid="category-title">{cat?.name}</h1>
      <p className="text-muted mt-2">{cat?.description}</p>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mt-10" data-testid="category-items">
        {items.map((it) => <ItemCard key={it.id} item={it} />)}
        {items.length === 0 && <p className="text-muted col-span-full" data-testid="category-empty">No items in this category yet.</p>}
      </div>
    </main>
  );
}
