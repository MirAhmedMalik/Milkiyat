import { useState } from "react";
import { Link } from "react-router-dom";
import { History } from "lucide-react";
import { useApi } from "../../lib/api";
import { usePrefs } from "../../context/prefs";
import { date } from "../../lib/format";
import { Card, Empty, Load, Tabs } from "../../components/ui";
import { TYPE_ICON } from "../../components/icons";
import DashHead from "../../components/DashHead";

const MONEY = ["deposit", "withdraw", "invest", "payout", "sale", "purchase", "bonus"];

export default function Activity() {
  const q = useApi("/dashboard/activity");
  const { money } = usePrefs();
  const [tab, setTab] = useState("all");
  return (
    <>
      <DashHead title="Activity" text="Everything that has happened on your account." />
      <Tabs value={tab} onChange={setTab} options={[["all", "All"], ["money", "Money"], ["other", "Everything else"]]} className="mb-5" />
      <Load q={q}>{(d) => {
        const list = d.filter((a) => tab === "all" || MONEY.includes(a.type) === (tab === "money"));
        if (!list.length) return <Empty icon={History} title="No activity" />;
        const days = [...new Set(list.map((a) => a.at.slice(0, 10)))];
        return <div className="space-y-6">{days.map((day) => <section key={day}><h2 className="text-sm font-semibold text-muted mb-2">{date(day, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</h2><Card className="divide-y divide-line">{list.filter((a) => a.at.startsWith(day)).map((a, i) => { const Icon = TYPE_ICON[a.type] || History; return <Link key={i} to={a.link} className="flex items-center gap-4 p-4 hover:bg-soft/60"><span className="w-9 h-9 rounded-xl bg-soft text-brand grid place-items-center shrink-0"><Icon className="w-[18px] h-[18px]" /></span><span className="flex-1 min-w-0 truncate font-medium">{a.label}</span>{a.amount !== undefined && <span className={a.amount > 0 ? "text-good font-semibold" : "font-semibold"}>{a.amount > 0 ? "+" : ""}{money(a.amount, { cents: 2 })}</span>}</Link>; })}</Card></section>)}</div>;
      }}</Load>
    </>
  );
}
