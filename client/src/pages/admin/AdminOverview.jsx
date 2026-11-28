import { Link } from "react-router-dom";
import { Building2, CircleHelp, Coins, MessageCircle, Play, ShieldCheck, Users } from "lucide-react";
import { api, useApi, useAction } from "../../lib/api";
import { usePrefs } from "../../context/prefs";
import { ago } from "../../lib/format";
import { Button, Card, Load, Stat } from "../../components/ui";
import DashHead from "../../components/DashHead";

export default function AdminOverview() {
  const q = useApi("/admin/overview");
  const { money } = usePrefs();
  const run = useAction(() => api("/admin/run-engine", { method: "POST" }), { success: (d) => (d.users ? `Paid ${money(d.total, { cents: 2 })} to ${d.users} people` : "Nothing was due") });
  return (
    <>
      <DashHead title="Admin" text="What needs attention today."><Button variant="outline" loading={run.isPending} onClick={() => run.mutate()}><Play className="w-4 h-4" />Run payouts and plans</Button></DashHead>
      <Load q={q}>{(d) => (
        <>
          <div className="grid sm:grid-cols-3 gap-4 mb-6">{[["Identity checks", d.kyc, "/admin/kyc", ShieldCheck], ["Open messages", d.tickets, "/admin/inbox", MessageCircle], ["Unanswered questions", d.questions, "/admin/inbox?tab=questions", CircleHelp]].map(([l, v, to, Icon]) => <Link key={l} to={to} className={`rounded-card border p-6 hover:shadow-lift transition-shadow ${v ? "bg-gold/10 border-gold/40" : "bg-surface border-line"}`}><Icon className="w-6 h-6 text-gold-ink" /><p className="font-display font-extrabold text-4xl mt-5">{v}</p><p className="text-muted">{l}</p></Link>)}</div>
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6"><Stat label="Users" value={d.users} icon={Users} /><Stat label="Properties" value={d.properties} icon={Building2} /><Stat label="Raised" value={money(d.raised, { compact: true })} icon={Coins} /><Stat label="Rent paid" value={money(d.rent, { compact: true })} icon={Coins} /></div>
          <Card className="p-6"><h2 className="font-bold text-lg mb-2">Latest investments</h2><ul className="divide-y divide-line">{d.recent.map((r) => <li key={r.id} className="flex items-center gap-4 py-3"><span className="flex-1 min-w-0 truncate"><b>{r.name}</b> <span className="text-muted">in {r.property.title.split(" — ")[0]}</span></span><span className="text-sm text-muted">{ago(r.date)}</span><span className="font-semibold w-24 text-right">{money(r.amount)}</span></li>)}</ul></Card>
        </>
      )}</Load>
    </>
  );
}
