import { useEffect, useState } from "react";
import { toast } from "sonner";
import { adminApi, api } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CategoryAdmin } from "@/pages/admin/CategoryAdmin";
import { ItemAdmin } from "@/pages/admin/ItemAdmin";
import { OrdersAdmin } from "@/pages/admin/OrdersAdmin";

export default function Admin() {
  const [pass, setPass] = useState(sessionStorage.getItem("bearcat_admin") || "");
  const [ok, setOk] = useState(false);
  const [cats, setCats] = useState([]);
  const client = adminApi(pass);
  const loadCats = () => api.get("/categories").then((r) => setCats(r.data));

  const login = async (e) => {
    e?.preventDefault();
    try {
      await adminApi(pass).post("/admin/login");
      sessionStorage.setItem("bearcat_admin", pass);
      setOk(true);
      loadCats();
    } catch { toast.error("Wrong passcode"); }
  };
  useEffect(() => { if (pass) login(); }, []); // eslint-disable-line

  if (!ok) return (
    <main className="max-w-sm mx-auto px-5 pt-24">
      <form onSubmit={login} className="space-y-4" data-testid="admin-login-form">
        <h1 className="font-display font-extrabold text-3xl">Admin</h1>
        <Input type="password" placeholder="Passcode" value={pass} onChange={(e) => setPass(e.target.value)} className="bg-white" data-testid="admin-passcode-input" />
        <button className="w-full bg-ink text-white py-3 rounded-full font-semibold" data-testid="admin-login-button">Enter</button>
      </form>
    </main>
  );

  return (
    <main className="max-w-6xl mx-auto px-5 md:px-8 pt-10">
      <h1 className="font-display font-extrabold text-4xl tracking-tight">Admin</h1>
      <Tabs defaultValue="items" className="mt-6">
        <TabsList>
          <TabsTrigger value="items" data-testid="admin-tab-items">Items</TabsTrigger>
          <TabsTrigger value="categories" data-testid="admin-tab-categories">Categories</TabsTrigger>
          <TabsTrigger value="orders" data-testid="admin-tab-orders">Orders</TabsTrigger>
        </TabsList>
        <TabsContent value="items"><ItemAdmin client={client} cats={cats} /></TabsContent>
        <TabsContent value="categories"><CategoryAdmin client={client} cats={cats} reload={loadCats} /></TabsContent>
        <TabsContent value="orders"><OrdersAdmin client={client} /></TabsContent>
      </Tabs>
    </main>
  );
}
