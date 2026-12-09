import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, inr } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const EMPTY = { category_id: "", name: "", brand: "", unit: "piece", description: "", images: "", price: "", discount_price: "", attributes: "", featured: false };
const toForm = (it) => ({ ...it, images: it.images.join("\n"), discount_price: it.discount_price ?? "", attributes: it.attributes.map((a) => `${a.name}: ${a.options.join(", ")}`).join("\n") });
const toBody = (f) => ({
  ...f,
  price: Number(f.price),
  discount_price: f.discount_price === "" ? null : Number(f.discount_price),
  images: f.images.split("\n").map((s) => s.trim()).filter(Boolean),
  attributes: f.attributes.split("\n").filter((l) => l.includes(":")).map((l) => {
    const [name, opts] = l.split(":");
    return { name: name.trim(), options: opts.split(",").map((s) => s.trim()).filter(Boolean) };
  }),
});

export const ItemAdmin = ({ client, cats }) => {
  const [items, setItems] = useState([]);
  const [f, setF] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const load = () => api.get("/items").then((r) => setItems(r.data));
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    if (!f.category_id) return toast.error("Choose a category");
    if (editId) await client.put(`/admin/items/${editId}`, toBody(f));
    else await client.post("/admin/items", toBody(f));
    toast.success("Item saved"); setF(EMPTY); setEditId(null); load();
  };
  const del = async (id) => { if (window.confirm("Delete item?")) { await client.delete(`/admin/items/${id}`); load(); } };
  const catName = (id) => cats.find((c) => c.id === id)?.name;

  return (
    <div className="grid md:grid-cols-2 gap-8 mt-6">
      <form onSubmit={save} className="space-y-3 bg-white border border-line rounded-xl p-5 h-fit" data-testid="item-form">
        <p className="font-semibold">{editId ? "Edit item" : "Add item"}</p>
        <select value={f.category_id} onChange={set("category_id")} className="w-full border border-input rounded-md h-9 px-3 text-sm" data-testid="item-category-select">
          <option value="">Select category</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <Input required placeholder="Item name" value={f.name} onChange={set("name")} data-testid="item-name-input" />
        <div className="grid grid-cols-2 gap-3">
          <Input placeholder="Brand" value={f.brand} onChange={set("brand")} data-testid="item-brand-input" />
          <Input placeholder="Unit (e.g. bag 50kg)" value={f.unit} onChange={set("unit")} data-testid="item-unit-input" />
          <Input required type="number" placeholder="Actual price ₹" value={f.price} onChange={set("price")} data-testid="item-price-input" />
          <Input type="number" placeholder="Discounted price ₹ (optional)" value={f.discount_price} onChange={set("discount_price")} data-testid="item-discount-input" />
        </div>
        <Textarea placeholder="Image URLs, one per line" value={f.images} onChange={set("images")} data-testid="item-images-input" />
        <Textarea placeholder={"Options, one per line e.g.\nColour: Red, Black\nLength: 90m, 180m\nGrade: 53, 43"} value={f.attributes} onChange={set("attributes")} rows={4} data-testid="item-attributes-input" />
        <Textarea placeholder="Description" value={f.description} onChange={set("description")} data-testid="item-description-input" />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.featured} onChange={(e) => setF({ ...f, featured: e.target.checked })} data-testid="item-featured-checkbox" /> Show on landing page</label>
        <button className="bg-ink text-white px-5 py-2 rounded-full text-sm" data-testid="item-save-button">Save</button>
      </form>
      <div className="space-y-2 max-h-[80vh] overflow-y-auto">
        {items.map((it) => (
          <div key={it.id} className="flex items-center gap-3 bg-white border border-line rounded-lg p-3" data-testid={`admin-item-${it.id}`}>
            <img src={it.images[0]} alt="" className="w-12 h-12 object-cover rounded" />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm truncate">{it.name}</p>
              <p className="text-xs text-muted">{catName(it.category_id)} · {inr(it.discount_price ?? it.price)}</p>
            </div>
            <button onClick={() => { setF(toForm(it)); setEditId(it.id); }} className="text-sm underline" data-testid="item-edit-button">Edit</button>
            <button onClick={() => del(it.id)} className="text-sm text-red-600" data-testid="item-delete-button">Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
};
