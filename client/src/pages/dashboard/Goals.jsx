import { useState } from "react";
import { Car, GraduationCap, Heart, House, MoonStar, Palmtree, Plus, Target, Trash2, Pencil } from "lucide-react";
import { api, useApi, useAction } from "../../lib/api";
import { usePrefs } from "../../context/prefs";
import { date, pct } from "../../lib/format";
import { Badge, Button, Card, Empty, ErrorBox, IconButton, Input, Load, Modal, Progress, Select, Slider, useConfirm } from "../../components/ui";
import DashHead from "../../components/DashHead";

const ICONS = { target: Target, home: House, education: GraduationCap, hajj: MoonStar, retirement: Palmtree, wedding: Heart, car: Car };
const LABELS = { target: "Something else", home: "A home", education: "Education", hajj: "Hajj or Umrah", retirement: "Retirement", wedding: "A wedding", car: "A car" };
const inYears = (n) => { const d = new Date(); d.setFullYear(d.getFullYear() + n); return d.toISOString().slice(0, 10); };

// What the goal would reach by its date, with rent reinvested at today's yield.
function forecast(g, yieldPct) {
  const months = Math.max(0, Math.round((new Date(g.targetDate) - Date.now()) / (30.44 * 86400000)));
  const r = yieldPct / 1200;
  const grow = (monthly) => { let v = g.current; for (let i = 0; i < months; i++) v = v * (1 + r) + monthly; return v; };
  const end = grow(g.monthly);
  const base = grow(0);
  const factor = r > 0 ? ((1 + r) ** months - 1) / r : months;
  return { months, end, need: factor > 0 ? Math.max(0, (g.targetAmount - base) / factor) : 0, ok: end >= g.targetAmount };
}

function GoalForm({ goal, free, onDone }) {
  const [f, setF] = useState(goal ? { ...goal, targetDate: goal.targetDate.slice(0, 10) } : { title: "", icon: "home", targetAmount: "5000", monthly: "100", allocation: Math.max(1, free), targetDate: inYears(3) });
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = useAction(() => api(goal ? `/goals/${goal.id}` : "/goals", { method: goal ? "PUT" : "POST", body: { title: f.title, icon: f.icon, targetAmount: Number(f.targetAmount), monthly: Number(f.monthly) || 0, allocation: Number(f.allocation), targetDate: f.targetDate } }), { quiet: true, success: goal ? "Goal updated" : "Goal created", onSuccess: onDone });
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <div className="grid sm:grid-cols-2 gap-4"><Input label="Name" required maxLength={60} value={f.title} onChange={up("title")} placeholder="First home" /><Select label="Saving for" value={f.icon} onChange={up("icon")} options={Object.entries(LABELS)} /><Input label="Target in US dollars" type="number" min="10" required value={f.targetAmount} onChange={up("targetAmount")} /><Input label="By" type="date" required min={new Date(Date.now() + 86400000).toISOString().slice(0, 10)} value={f.targetDate} onChange={up("targetDate")} /></div>
      <Input label="You plan to add each month" type="number" min="0" value={f.monthly} onChange={up("monthly")} />
      <Slider label="Share of your portfolio for this goal" min={1} max={Math.max(1, free)} value={Number(f.allocation)} onChange={(v) => setF({ ...f, allocation: v })} display={`${f.allocation}%`} />
      {save.isError && <ErrorBox error={save.error} />}
      <Button type="submit" size="lg" className="w-full" loading={save.isPending}>{goal ? "Save changes" : "Create goal"}</Button>
    </form>
  );
}

export default function Goals() {
  const q = useApi("/goals");
  const { money } = usePrefs();
  const [edit, setEdit] = useState(null);
  const [ask, confirm] = useConfirm();
  const del = useAction((g) => api(`/goals/${g.id}`, { method: "DELETE" }), { success: "Goal deleted" });
  const used = (q.data?.goals || []).reduce((s, g) => s + g.allocation, 0);
  const free = 100 - used;
  return (
    <>
      <DashHead title="Goals" text="Give your portfolio a purpose and see if you are on track."><Button disabled={free <= 0} onClick={() => setEdit({})}><Plus className="w-4 h-4" />New goal</Button></DashHead>
      <Load q={q}>{(d) => d.goals.length === 0 ? <Empty icon={Target} title="No goals yet" text="Save toward a home, Hajj, a wedding or anything else." action={<Button onClick={() => setEdit({})}>Set a goal</Button>} /> : (
        <>
          <div className="grid lg:grid-cols-2 gap-5">{d.goals.map((g) => {
            const Icon = ICONS[g.icon] || Target;
            const p = (g.current / g.targetAmount) * 100;
            const f = forecast(g, d.avgYield);
            return (
              <Card key={g.id} className="p-6">
                <div className="flex items-start gap-4"><span className="w-12 h-12 rounded-2xl bg-gold/15 text-gold-ink grid place-items-center shrink-0"><Icon className="w-6 h-6" /></span><div className="flex-1 min-w-0"><h2 className="font-bold text-xl truncate">{g.title}</h2><p className="text-sm text-muted">By {date(g.targetDate, { month: "short", year: "numeric" })}</p></div><IconButton label="Edit goal" onClick={() => setEdit(g)}><Pencil className="w-4 h-4" /></IconButton><IconButton label="Delete goal" onClick={() => ask({ title: "Delete this goal?", text: "Your investments are not affected.", onConfirm: () => del.mutate(g) })}><Trash2 className="w-4 h-4" /></IconButton></div>
                <div className="flex items-baseline justify-between mt-6 mb-2"><span className="font-display font-bold text-2xl">{money(g.current)}</span><span className="text-muted">of {money(g.targetAmount)}</span></div>
                <Progress value={p} tone="gold" className="!h-3" />
                <div className="flex items-center justify-between mt-4"><Badge tone={f.ok ? "good" : "warn"}>{f.ok ? "On track" : "Behind plan"}</Badge><span className="text-sm text-muted">{pct(Math.min(100, p), 0)} there, uses {g.allocation}% of portfolio</span></div>
                <p className="text-sm mt-4 rounded-xl bg-soft p-3.5">{f.ok ? `At ${money(g.monthly)} a month this is projected to reach ${money(f.end)}.` : `Projected to reach ${money(f.end)}. Adding about ${money(Math.ceil(f.need))} a month would get you there.`}</p>
              </Card>
            );
          })}</div>
          <p className="text-sm text-muted mt-5">Forecasts assume rent is reinvested at {pct(d.avgYield)} a year. {free > 0 ? `${free}% of your portfolio is not assigned to a goal.` : "Your whole portfolio is assigned to goals."}</p>
        </>
      )}</Load>
      <Modal open={Boolean(edit)} onClose={() => setEdit(null)} title={edit?.id ? "Edit goal" : "New goal"}>{edit && <GoalForm goal={edit.id ? edit : null} free={edit.id ? free + edit.allocation : free} onDone={() => setEdit(null)} />}</Modal>
      {confirm}
    </>
  );
}
