import { useState } from "react";
import { BellRing, Plus, Trash2 } from "lucide-react";
import { api, useApi, useAction } from "../../lib/api";
import { ago } from "../../lib/format";
import { Badge, Button, Card, Empty, ErrorBox, IconButton, Input, Load, Modal, Select } from "../../components/ui";
import DashHead from "../../components/DashHead";

const TYPES = [["funding_above", "Funding reaches a level"], ["yield_above", "Projected yield reaches a level"], ["new_in_city", "A new listing appears in a city"]];
const text = (a) => a.type === "new_in_city" ? `New listing in ${a.city}` : `${a.property?.title.split(" — ")[0] || "Removed property"}: ${a.type === "funding_above" ? "funding" : "yield"} reaches ${a.threshold}%`;

function AlertForm({ onDone }) {
  const props = useApi("/properties");
  const list = props.data || [];
  const [f, setF] = useState({ type: "funding_above", propertyId: "", city: "", threshold: "90" });
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = useAction(() => api("/alerts", { method: "POST", body: f.type === "new_in_city" ? { type: f.type, city: f.city } : { type: f.type, propertyId: Number(f.propertyId), threshold: Number(f.threshold) } }), { quiet: true, success: "Alert created", onSuccess: onDone });
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <Select label="Tell me when" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value, threshold: e.target.value === "yield_above" ? "10" : "90" })} options={TYPES} />
      {f.type === "new_in_city" ? <Select label="City" required value={f.city} onChange={up("city")} options={[["", "Choose a city"], ...[...new Set(list.map((p) => p.city))].sort()]} /> : <><Select label="Property" required value={f.propertyId} onChange={up("propertyId")} options={[["", "Choose a property"], ...list.map((p) => [p.id, p.title])]} /><Input label="Percentage" type="number" min="0.5" max="100" step="0.5" required value={f.threshold} onChange={up("threshold")} /></>}
      {save.isError && <ErrorBox error={save.error} />}
      <Button type="submit" size="lg" className="w-full" loading={save.isPending}>Create alert</Button>
    </form>
  );
}

export default function Alerts() {
  const q = useApi("/alerts");
  const [open, setOpen] = useState(false);
  const toggle = useAction((a) => api(`/alerts/${a.id}`, { method: "PATCH", body: { active: !a.active } }));
  const del = useAction((a) => api(`/alerts/${a.id}`, { method: "DELETE" }), { success: "Alert deleted" });
  return (
    <>
      <DashHead title="Alerts" text="We notify you the moment something changes."><Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" />New alert</Button></DashHead>
      <Load q={q}>{(list) => list.length === 0 ? <Empty icon={BellRing} title="No alerts" text="Follow funding, yields or new listings in a city." action={<Button onClick={() => setOpen(true)}>Create an alert</Button>} /> : <Card className="divide-y divide-line">{list.map((a) => <div key={a.id} className="p-5 flex flex-wrap items-center gap-4"><BellRing className="w-5 h-5 text-brand" /><div className="flex-1 min-w-[200px]"><p className="font-semibold">{text(a)}</p><p className="text-sm text-muted">{a.firedAt ? `Last sent ${ago(a.firedAt)}` : "Not triggered yet"}</p></div><Badge tone={a.active ? "good" : "neutral"}>{a.active ? "On" : "Off"}</Badge><Button size="sm" variant="outline" onClick={() => toggle.mutate(a)}>{a.active ? "Turn off" : "Turn on"}</Button><IconButton label="Delete alert" onClick={() => del.mutate(a)}><Trash2 className="w-4 h-4" /></IconButton></div>)}</Card>}</Load>
      <Modal open={open} onClose={() => setOpen(false)} title="New alert">{open && <AlertForm onDone={() => setOpen(false)} />}</Modal>
    </>
  );
}
