import { CalendarDays, Coins, Hourglass } from "lucide-react";
import { useApi } from "../../lib/api";
import { usePrefs } from "../../context/prefs";
import { date, monthName } from "../../lib/format";
import { Button, Card, Empty, Load, Stat } from "../../components/ui";
import { Bars } from "../../components/charts";
import { MiniProperty } from "../../components/PropertyCard";
import DashHead from "../../components/DashHead";

export default function Income() {
  const q = useApi("/dashboard/payouts");
  const { money } = usePrefs();
  return (
    <>
      <DashHead title="Income" text="Rent paid to you, month by month."><Button to="/dashboard/auto-invest" variant="outline">Reinvest automatically</Button></DashHead>
      <Load q={q}>{(d) => {
        const months = [...new Set(d.payouts.map((p) => p.period))];
        const avg = d.monthly.length ? d.total / d.monthly.length : 0;
        return (
          <>
            <div className="grid sm:grid-cols-3 gap-4 mb-6"><Stat label="Received so far" value={money(d.total, { cents: 2 })} icon={Coins} tone="good" /><Stat label="Average a month" value={money(avg, { cents: 2 })} icon={CalendarDays} /><Stat label={`Projected for ${date(d.next.date, { day: "numeric", month: "short" })}`} value={money(d.next.estimate, { cents: 2 })} icon={Hourglass} sub="On shares held all month" /></div>
            {d.payouts.length === 0 ? <Empty icon={CalendarDays} title="No rent yet" text="Rent is paid after the first full calendar month you hold shares." action={d.next.items.length === 0 && <Button to="/properties">Browse properties</Button>} /> : (
              <div className="grid xl:grid-cols-[1.4fr_1fr] gap-6">
                <Card className="p-6"><h2 className="font-bold text-lg mb-4">Rent by month</h2><Bars data={d.monthly} x="month" y="rent" name="Rent" fmt={(v) => money(v, { cents: 2 })} labelFmt={(m) => monthName(m)} height={280} /></Card>
                <Card className="p-6"><h2 className="font-bold text-lg mb-4">Next payout</h2><div className="space-y-4">{d.next.items.map((i) => <div key={i.propertyId} className="flex justify-between gap-4"><span className="min-w-0"><span className="block font-medium truncate">{i.title.split(" — ")[0]}</span><span className="text-sm text-muted">{i.city}</span></span><span className="font-semibold">{money(i.amount, { cents: 2 })}</span></div>)}</div></Card>
                <Card className="xl:col-span-2">{months.slice(0, 12).map((m) => { const rows = d.payouts.filter((p) => p.period === m); return <details key={m} className="group border-b border-line last:border-0" open={m === months[0]}><summary className="flex justify-between items-center p-5 cursor-pointer list-none font-semibold"><span>{monthName(m, { month: "long", year: "numeric" })}</span><span className="text-good">+{money(rows.reduce((s, r) => s + r.amount, 0), { cents: 2 })}</span></summary><div className="px-5 pb-5 space-y-3">{rows.map((r) => <MiniProperty key={r.id} p={r.property} to={`/property/${r.property.id}`} right={<span className="font-semibold">{money(r.amount, { cents: 2 })}</span>} />)}</div></details>; })}</Card>
              </div>
            )}
          </>
        );
      }}</Load>
    </>
  );
}
