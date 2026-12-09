import { useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";

const EMPTY = { name: "", image: "", description: "" };

export const CategoryAdmin = ({ client, cats, reload }) => {
  const [f, setF] = useState(EMPTY);
  const [editId, setEditId] = useState(null);
  const save = async (e) => {
    e.preventDefault();
    if (editId) await client.put(`/admin/categories/${editId}`, f);
    else await client.post("/admin/categories", f);
    toast.success("Category saved");
    setF(EMPTY); setEditId(null); reload();
  };
  const del = async (id) => {
    if (!window.confirm("Delete category and all its items?")) return;
    await client.delete(`/admin/categories/${id}`); reload();
  };
  return (
    <div className="grid md:grid-cols-2 gap-8 mt-6">
      <form onSubmit={save} className="space-y-3 bg-white border border-line rounded-xl p-5 h-fit" data-testid="category-form">
        <p className="font-semibold">{editId ? "Edit category" : "Add category"}</p>
        <Input required placeholder="Name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} data-testid="category-name-input" />
        <Input placeholder="Image URL" value={f.image} onChange={(e) => setF({ ...f, image: e.target.value })} data-testid="category-image-input" />
        <Input placeholder="Short description" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} data-testid="category-desc-input" />
        <button className="bg-ink text-white px-5 py-2 rounded-full text-sm" data-testid="category-save-button">Save</button>
      </form>
      <div className="space-y-2">
        {cats.map((c) => (
          <div key={c.id} className="flex items-center gap-3 bg-white border border-line rounded-lg p-3" data-testid={`admin-category-${c.id}`}>
            <img src={c.image} alt="" className="w-12 h-12 object-cover rounded" />
            <span className="flex-1 font-medium">{c.name}</span>
            <button onClick={() => { setF({ name: c.name, image: c.image, description: c.description }); setEditId(c.id); }} className="text-sm underline" data-testid="category-edit-button">Edit</button>
            <button onClick={() => del(c.id)} className="text-sm text-red-600" data-testid="category-delete-button">Delete</button>
          </div>
        ))}
      </div>
    </div>
  );
};
