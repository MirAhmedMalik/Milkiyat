import { useState } from "react";
import { Pause, Play, Plus, Trash2, Zap } from "lucide-react";
import { api, useApi, useAction } from "../../lib/api";
import { usePrefs } from "../../context/prefs";
import { date } from "../../lib/format";
import { Badge, Button, Card, Empty, ErrorBox, IconButton, Input, Load, Modal, Select, useConfirm } from "../../components/ui";
import DashHead from "../../components/DashHead";
import { useToast } from "../../context/toast";

const STRATEGY = { highest_yield: "The highest projected yield", most_funded: "The listing closest to fully funded", city: "The best yield in one city", property: "One property I choose" };
const name = (p) => p.strategy === "property" ? p.property?.title.split(" — ")[0] || "A removed property" : p.strategy === "city" ? `Best yield in ${p.city}` : STRATEGY[p.strategy];

function PlanForm({ onDone }) {
  const props = useApi("/properties");
  const open = (props.data || []).filter((p) => p.available && p.percentFunded < 99.999);
  const cities = [...new Set(open.map((p) => p.city))].sort();
  const [f, setF] = useState({ strategy: "highest_yield", propertyId: "", city: "", amount: "25", frequency: "monthly" });
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = useAction(() => api("/plans", { method: "POST", body: { strategy: f.strategy, frequency: f.frequency, amount: Number(f.amount), ...(f.strategy === "property" ? { propertyId: Number(f.propertyId) } : {}), ...(f.strategy === "city" ? { city: f.city } : {}) } }), { quiet: true, success: "Plan created", onSuccess: onDone });
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <Select label="Invest in" value={f.strategy} onChange={up("strategy")} options={Object.entries(STRATEGY)} />
      {f.strategy === "property" && <Select label="Property" required value={f.propertyId} onChange={up("propertyId")} options={[["", "Choose a property"], ...open.map((p) => [p.id, `${p.title} (from $${p.minInvestment})`])]} />}
      {f.strategy === "city" && <Select label="City" required value={f.city} onChange={up("city")} options={[["", "Choose a city"], ...cities]} />}
      <div className="grid grid-cols-2 gap-4"><Input label="Amount in US dollars" type="number" min="5" max="10000" step="0.01" required value={f.amount} onChange={up("amount")} /><Select label="How often" value={f.frequency} onChange={up("frequency")} options={[["monthly", "Every month"], ["weekly", "Every week"]]} /></div>
      {save.isError && <ErrorBox error={save.error} />}
      <Button type="submit" size="lg" className="w-full" loading={save.isPending}>Create plan</Button>
    </form>
  );
}

export default function AutoInvest() {
  const q = useApi("/plans");
  const { money } = usePrefs();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [ask, confirm] = useConfirm();
  const toggle = useAction((p) => api(`/plans/${p.id}`, { method: "PATCH", body: { active: !p.active } }), { success: (d) => (d.active ? "Plan resumed" : "Plan paused") });
  const run = useAction((p) => api(`/plans/${p.id}/run`, { method: "POST" }), { onSuccess: (d) => toast(d.plan.lastResult, d.ok ? "good" : "bad") });
  const del = useAction((p) => api(`/plans/${p.id}`, { method: "DELETE" }), { success: "Plan deleted" });
  return (
    <>
      <DashHead title="Auto-invest" text="Put a set amount to work on a schedule, from your wallet."><Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" />New plan</Button></DashHead>
      <Load q={q}>{(list) => list.length === 0 ? <Empty icon={Zap} title="No plans yet" text="A plan buys shares for you each week or month." action={<Button onClick={() => setOpen(true)}>Create a plan</Button>} /> : (
        <div className="grid lg:grid-cols-2 gap-5">{list.map((p) => (
          <Card key={p.id} className="p-6">
            <div className="flex items-start justify-between gap-4"><div><p className="font-display font-extrabold text-[28px] leading-none">{money(p.amount)}</p><p className="text-muted mt-1">every {p.frequency === "weekly" ? "week" : "month"}</p></div><Badge tone={p.active ? "good" : "neutral"}>{p.active ? "Active" : "Paused"}</Badge></div>
            <p className="font-semibold mt-5">{name(p)}</p>
            <p className="text-sm text-muted mt-1">{p.active ? `Next on ${date(p.nextRun)}` : "Will not run while paused"}</p>
            {p.lastResult && <p className="text-sm rounded-xl bg-soft px-3.5 py-2.5 mt-4">{p.lastResult}</p>}
            <div className="flex gap-2 mt-5"><Button size="sm" variant="soft" loading={run.isPending && run.variables?.id === p.id} onClick={() => run.mutate(p)}><Zap className="w-4 h-4" />Run now</Button><Button size="sm" variant="outline" onClick={() => toggle.mutate(p)}>{p.active ? <><Pause className="w-4 h-4" />Pause</> : <><Play className="w-4 h-4" />Resume</>}</Button><IconButton label="Delete plan" className="ml-auto" onClick={() => ask({ title: "Delete this plan?", text: "Shares it already bought stay in your portfolio.", onConfirm: () => del.mutate(p) })}><Trash2 className="w-[18px] h-[18px]" /></IconButton></div>
          </Card>
        ))}</div>
      )}</Load>
      <Modal open={open} onClose={() => setOpen(false)} title="New auto-invest plan">{open && <PlanForm onDone={() => setOpen(false)} />}</Modal>
      {confirm}
    </>
  );
}
