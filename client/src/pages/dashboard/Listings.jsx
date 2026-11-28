import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus, Tag } from "lucide-react";
import { api, useApi, useAction } from "../../lib/api";
import { usePrefs } from "../../context/prefs";
import { date, pct } from "../../lib/format";
import { Badge, Button, Card, Empty, ErrorBox, Input, Load, Modal, Select, useConfirm } from "../../components/ui";
import { MiniProperty } from "../../components/PropertyCard";
import DashHead from "../../components/DashHead";

const TONE = { open: "gold", sold: "good", cancelled: "neutral" };

function SellForm({ holdings, start, onDone }) {
  const { money } = usePrefs();
  const list = holdings.filter((h) => h.sellable >= 1);
  const [pid, setPid] = useState(String(list.find((h) => h.propertyId === Number(start))?.propertyId || list[0]?.propertyId || ""));
  const h = list.find((x) => x.propertyId === Number(pid));
  const [units, setUnits] = useState("");
  const [ask, setAsk] = useState("");
  const u = Number(units) || 0;
  const a = Number(ask) || 0;
  const save = useAction(() => api("/listings", { method: "POST", body: { propertyId: Number(pid), units: u, askPrice: a } }), { quiet: true, success: "Your shares are on the market", onSuccess: onDone });
  if (!list.length) return <p className="text-muted">You have no shares available to sell. Shares already on sale cannot be listed again.</p>;
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <Select label="Property" value={pid} onChange={(e) => { setPid(e.target.value); setUnits(""); setAsk(""); }} options={list.map((x) => [x.propertyId, `${x.title} (${money(x.sellable)} available)`])} />
      <div className="grid sm:grid-cols-2 gap-4"><Input label="Face value to sell" type="number" min="1" max={h?.sellable} step="0.01" required value={units} onChange={(e) => { setUnits(e.target.value); if (!ask || Number(ask) === u) setAsk(e.target.value); }} hint={`Up to $${h?.sellable}`} /><Input label="Your price" type="number" min="1" step="0.01" required value={ask} onChange={(e) => setAsk(e.target.value)} hint={u && a ? `${pct(Math.abs((a / u - 1) * 100))} ${a >= u ? "above" : "below"} face value` : "Between half and double face value"} /></div>
      {u > 0 && a > 0 && h && <p className="rounded-2xl bg-soft p-4 text-sm">A buyer would see a yield of <b>{pct((u * h.expectedYield) / a)}</b> on your price. You stop earning rent on these shares when they sell.</p>}
      {save.isError && <ErrorBox error={save.error} />}
      <Button type="submit" size="lg" className="w-full" loading={save.isPending}>Put on the market</Button>
    </form>
  );
}

export default function Listings() {
  const q = useApi("/listings/mine");
  const d = useApi("/dashboard/me");
  const { money } = usePrefs();
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(params.has("sell"));
  const [ask, confirm] = useConfirm();
  const cancel = useAction((l) => api(`/listings/${l.id}/cancel`, { method: "POST" }), { success: "Listing cancelled" });
  const close = () => { setOpen(false); if (params.has("sell")) setParams({}, { replace: true }); };
  return (
    <>
      <DashHead title="My sales" text="Shares you are selling, have sold, or bought from others."><Button to="/marketplace" variant="outline">Resale market</Button><Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" />Sell shares</Button></DashHead>
      <Load q={q}>{(list) => list.length === 0 ? <Empty icon={Tag} title="No sales yet" text="List shares you own and choose your own price." action={<Button onClick={() => setOpen(true)}>Sell shares</Button>} /> : (
        <Card className="divide-y divide-line">{list.map((l) => (
          <div key={l.id} className="p-5 flex flex-col sm:flex-row sm:items-center gap-4"><MiniProperty p={l.property} to={`/property/${l.property.id}`} className="flex-1 min-w-0" /><div className="flex items-center gap-5 justify-between sm:justify-end"><div><p className="font-semibold">{money(l.askPrice)}</p><p className="text-sm text-muted">for {money(l.units)} of shares</p></div><div className="text-right"><Badge tone={l.side === "buy" ? "brand" : TONE[l.status]}>{l.side === "buy" ? "Bought" : { open: "On sale", sold: "Sold", cancelled: "Cancelled" }[l.status]}</Badge><p className="text-xs text-muted mt-1">{date(l.closedAt || l.createdAt)}</p></div>{l.side === "sell" && l.status === "open" && <Button size="sm" variant="danger" onClick={() => ask({ title: "Cancel this listing?", text: "Your shares stay in your portfolio.", action: "Cancel listing", onConfirm: () => cancel.mutate(l) })}>Cancel</Button>}</div></div>
        ))}</Card>
      )}</Load>
      <Modal open={open} onClose={close} title="Sell shares">{open && <Load q={d}>{(x) => <SellForm holdings={x.holdings} start={params.get("sell")} onDone={close} />}</Load>}</Modal>
      {confirm}
    </>
  );
}
