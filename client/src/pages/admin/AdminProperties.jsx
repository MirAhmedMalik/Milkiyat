import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { api, useApi, useAction } from "../../lib/api";
import { usePrefs } from "../../context/prefs";
import { pct } from "../../lib/format";
import { Badge, Button, Card, ErrorBox, IconButton, Input, Load, Modal, Select, Textarea, Toggle, useConfirm } from "../../components/ui";
import { MiniProperty } from "../../components/PropertyCard";
import DashHead from "../../components/DashHead";

const BLANK = { title: "", city: "Lahore", description: "", imageUrl: "", listingType: "Buy", category: "Apartment", priceTotal: "100000", minInvestment: "10", expectedYield: "9", bedrooms: "2", bathrooms: "1", area: "1000", occupancy: "90", featured: false, available: true, amenities: "", lat: "", lng: "" };

function Form({ p, onDone }) {
  const [f, setF] = useState(p ? { ...p, imageUrl: p.imageUrl || "", description: p.description || "", amenities: p.amenities.join(", "), lat: p.lat ?? "", lng: p.lng ?? "" } : BLANK);
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const num = (k) => Number(f[k]);
  const save = useAction(() => api(p ? `/admin/properties/${p.id}` : "/admin/properties", { method: p ? "PUT" : "POST", body: {
    title: f.title, city: f.city, description: f.description, imageUrl: f.imageUrl.trim(), listingType: f.listingType, category: f.category,
    priceTotal: num("priceTotal"), minInvestment: num("minInvestment"), expectedYield: num("expectedYield"), bedrooms: num("bedrooms"), bathrooms: num("bathrooms"), area: num("area"), occupancy: num("occupancy"),
    featured: f.featured, available: f.available, amenities: f.amenities.split(",").map((s) => s.trim()).filter(Boolean), lat: f.lat === "" ? null : num("lat"), lng: f.lng === "" ? null : num("lng"),
  } }), { quiet: true, success: p ? "Property saved" : "Property listed", onSuccess: onDone });
  const N = (label, k, extra) => <Input label={label} type="number" required value={f[k]} onChange={up(k)} {...extra} />;
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <Input label="Title" required value={f.title} onChange={up("title")} />
      <div className="grid sm:grid-cols-3 gap-4"><Input label="City" required value={f.city} onChange={up("city")} /><Select label="Type" value={f.category} onChange={up("category")} options={["Apartment", "House", "Villa", "Commercial Plot", "Residential Plot"]} /><Select label="Listing" value={f.listingType} onChange={up("listingType")} options={["Buy", "Rent"]} />{N("Price in USD", "priceTotal", { min: 100 })}{N("Minimum in USD", "minInvestment", { min: 1 })}{N("Yield %", "expectedYield", { min: 0, max: 50, step: 0.1 })}{N("Bedrooms", "bedrooms", { min: 0 })}{N("Bathrooms", "bathrooms", { min: 0 })}{N("Area ft²", "area", { min: 1 })}{N("Occupancy %", "occupancy", { min: 0, max: 100 })}{N("Latitude", "lat", { required: false, step: "any" })}{N("Longitude", "lng", { required: false, step: "any" })}</div>
      <Input label="Photo link" type="url" value={f.imageUrl} onChange={up("imageUrl")} placeholder="https://" />
      <Input label="Amenities, separated by commas" value={f.amenities} onChange={up("amenities")} placeholder="Parking, Security" />
      <Textarea label="Description" value={f.description} onChange={up("description")} />
      <div className="grid sm:grid-cols-2 gap-4"><Toggle label="Featured" checked={f.featured} onChange={(v) => setF({ ...f, featured: v })} /><Toggle label="Open to invest" checked={f.available} onChange={(v) => setF({ ...f, available: v })} /></div>
      {save.isError && <ErrorBox error={save.error} />}
      <Button type="submit" size="lg" className="w-full" loading={save.isPending}>{p ? "Save property" : "List property"}</Button>
    </form>
  );
}

export default function AdminProperties() {
  const q = useApi("/admin/properties");
  const { money } = usePrefs();
  const [edit, setEdit] = useState(null);
  const [term, setTerm] = useState("");
  const [ask, confirm] = useConfirm();
  const del = useAction((p) => api(`/admin/properties/${p.id}`, { method: "DELETE" }), { success: "Property deleted" });
  return (
    <>
      <DashHead title="Properties"><input aria-label="Search properties" className="field !w-56" placeholder="Search" value={term} onChange={(e) => setTerm(e.target.value)} /><Button onClick={() => setEdit({})}><Plus className="w-4 h-4" />New property</Button></DashHead>
      <Load q={q}>{(d) => <Card className="overflow-x-auto"><table className="w-full min-w-[720px] text-left"><thead><tr className="text-sm text-muted">{["Property", "Price", "Yield", "Funded", "Status", ""].map((h) => <th key={h} scope="col" className="p-4 font-medium">{h}</th>)}</tr></thead><tbody>{d.filter((p) => `${p.title} ${p.city}`.toLowerCase().includes(term.toLowerCase())).map((p) => <tr key={p.id} className="border-t border-line"><td className="p-4 max-w-[280px]"><MiniProperty p={p} to={`/property/${p.id}`} /></td><td className="p-4">{money(p.priceTotal, { compact: true })}</td><td className="p-4">{pct(p.expectedYield)}</td><td className="p-4">{pct(p.percentFunded, 0)}</td><td className="p-4"><Badge tone={p.available ? "good" : "neutral"}>{p.available ? "Open" : "Closed"}</Badge></td><td className="p-4 whitespace-nowrap text-right"><IconButton label={`Edit ${p.title}`} onClick={() => setEdit(p)} className="!inline-grid"><Pencil className="w-4 h-4" /></IconButton><IconButton label={`Delete ${p.title}`} onClick={() => ask({ title: "Delete this property?", text: "This cannot be undone. Properties with investors cannot be deleted.", onConfirm: () => del.mutate(p) })} className="!inline-grid"><Trash2 className="w-4 h-4" /></IconButton></td></tr>)}</tbody></table></Card>}</Load>
      <Modal open={Boolean(edit)} onClose={() => setEdit(null)} title={edit?.id ? "Edit property" : "New property"} wide>{edit && <Form p={edit.id ? edit : null} onDone={() => setEdit(null)} />}</Modal>
      {confirm}
    </>
  );
}
