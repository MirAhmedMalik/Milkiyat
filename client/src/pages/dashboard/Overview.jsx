import { Link } from "react-router-dom";
import { ArrowRight, Building2, CalendarDays, ChartPie, Plus, ShieldAlert, TrendingUp, Wallet } from "lucide-react";
import { useApi } from "../../lib/api";
import { useAuth } from "../../context/auth";
import { usePrefs } from "../../context/prefs";
import { date, monthName, pct, share } from "../../lib/format";
import { Badge, Button, Card, Empty, Load, Progress, Stat } from "../../components/ui";
import { Donut, Trend } from "../../components/charts";
import { MiniProperty } from "../../components/PropertyCard";
import DashHead from "../../components/DashHead";

function Checklist({ d, user }) {
  const steps = [["Add demo funds", "/dashboard/wallet", d.stats.walletBalance > 0 || d.stats.propertiesOwned > 0], ["Make your first investment", "/properties", d.stats.propertiesOwned > 0], ["Verify your identity", "/kyc", user.kycStatus === "verified"], ["Find your matches", "/match", Boolean(user.riskProfile)]];
  const done = steps.filter((s) => s[2]).length;
  if (done === steps.length || (d.stats.propertiesOwned > 2 && user.kycStatus === "verified")) return null;
  return (
    <Card className="p-6 mb-6">
      <div className="flex items-center justify-between mb-3"><h2 className="font-bold text-lg">Get set up</h2><span className="text-sm text-muted">{done} of {steps.length}</span></div>
      <Progress value={(done / steps.length) * 100} />
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-5">{steps.map(([l, to, ok]) => ok ? <p key={l} className="rounded-2xl bg-good/10 text-good p-4 font-semibold text-sm">{l}: done</p> : <Link key={l} to={to} className="rounded-2xl border border-line p-4 font-semibold text-sm flex justify-between items-center hover:border-brand">{l}<ArrowRight className="w-4 h-4" /></Link>)}</div>
    </Card>
  );
}

export default function Overview() {
  const { user } = useAuth();
  const { money } = usePrefs();
  const q = useApi("/dashboard/me");
  const goals = useApi("/goals");
  const h = new Date().getHours();
  return (
    <>
      <DashHead title={`Good ${h < 12 ? "morning" : h < 18 ? "afternoon" : "evening"}, ${user.name.split(" ")[0]}`} text="Here is where your money is today."><Button to="/dashboard/wallet" variant="outline"><Plus className="w-4 h-4" />Add funds</Button><Button to="/properties">Invest</Button></DashHead>
      <Load q={q}>{(d) => (
        <>
          {d.kycStatus !== "verified" && d.kycStatus !== "review" && <Link to="/kyc" className="flex items-center gap-3 rounded-2xl bg-gold/15 text-gold-ink p-4 mb-6 font-semibold"><ShieldAlert className="w-5 h-5 shrink-0" /><span className="flex-1">Verify your identity to invest more than $500.</span><ArrowRight className="w-5 h-5" /></Link>}
          <Checklist d={d} user={user} />
          <div className="relative overflow-hidden rounded-card bg-deep text-white p-7 mb-6">
            <div className="khatam absolute inset-0 opacity-[.06]" />
            <div className="relative grid sm:grid-cols-[1.4fr_1fr_1fr_1fr] gap-6">
              <div><p className="text-white/60">Portfolio value</p><p className="font-display font-extrabold text-[44px] leading-none mt-2">{money(d.stats.totalInvested)}</p><p className="text-white/60 text-sm mt-2">At face value of your shares</p></div>
              {[["Rent received", money(d.stats.rentReceived, { cents: 2 })], ["Projected a year", money(d.stats.projectedAnnualIncome, { cents: 2 })], ["Average yield", pct(d.stats.avgYield)]].map(([k, v]) => <div key={k} className="sm:pt-1"><p className="text-white/60 text-sm">{k}</p><p className="font-display font-bold text-2xl mt-1.5 text-gold">{v}</p></div>)}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4 mb-6 max-sm:grid-cols-1"><Stat label="Wallet" value={money(d.stats.walletBalance, { cents: 2 })} icon={Wallet} /><Stat label="Properties" value={d.stats.propertiesOwned} icon={Building2} /><Stat label="Projected next month" value={money(d.stats.projectedAnnualIncome / 12, { cents: 2 })} icon={CalendarDays} /></div>
          {d.holdings.length === 0 ? <Empty icon={ChartPie} title="Your portfolio is empty" text="Add demo funds, then pick a property. You can start from $5." action={<Button to="/properties">Browse properties</Button>} /> : (
            <div className="grid xl:grid-cols-[1.5fr_1fr] gap-6">
              <Card className="p-6"><h2 className="font-bold text-lg mb-4">Invested over time</h2><Trend data={d.series} x="month" series={[{ key: "invested", name: "Invested" }]} fmt={(v) => money(v)} tickFmt={(v) => money(v, { compact: true })} labelFmt={(m) => monthName(m)} /></Card>
              <Card className="p-6"><h2 className="font-bold text-lg mb-5">By city</h2><Donut data={d.byCity} fmt={(v) => money(v)} center={d.byCity.length} label={d.byCity.length === 1 ? "city" : "cities"} /></Card>
              <Card className="p-6"><div className="flex justify-between mb-4"><h2 className="font-bold text-lg">Top holdings</h2><Link to="/dashboard/portfolio" className="link text-sm">See all</Link></div><div className="space-y-4">{d.holdings.slice(0, 4).map((x) => <MiniProperty key={x.propertyId} p={x} to={`/property/${x.propertyId}`} right={<span className="text-right"><span className="block font-semibold">{money(x.units)}</span><span className="block text-sm text-muted">{share(x.percentOwnership)} owned</span></span>} />)}</div></Card>
              <Card className="p-6"><div className="flex justify-between mb-4"><h2 className="font-bold text-lg">Goals</h2><Link to="/dashboard/goals" className="link text-sm">Manage</Link></div>
                {goals.data?.goals.length ? <div className="space-y-5">{goals.data.goals.slice(0, 3).map((g) => { const p = (g.current / g.targetAmount) * 100; return <div key={g.id}><div className="flex justify-between text-sm mb-2"><span className="font-semibold">{g.title}</span><span className="text-muted">{pct(Math.min(100, p), 0)} of {money(g.targetAmount, { compact: true })}</span></div><Progress value={p} tone="gold" /></div>; })}</div> : <p className="text-muted">Set a goal to see how close you are. <Link to="/dashboard/goals" className="link">Add one</Link></p>}
              </Card>
              <Card className="p-6 xl:col-span-2"><div className="flex justify-between mb-2"><h2 className="font-bold text-lg">Latest investments</h2><Link to="/dashboard/activity" className="link text-sm">All activity</Link></div><ul className="divide-y divide-line">{d.investments.slice(0, 5).map((x) => <li key={x.id} className="flex items-center gap-3 py-3"><TrendingUp className="w-5 h-5 text-brand shrink-0" /><Link to={`/property/${x.property.id}`} className="font-medium truncate hover:text-brand flex-1">{x.property.title.split(" — ")[0]}</Link>{x.kind !== "buy" && <Badge>{{ auto: "Auto", resale_buy: "Resale", resale_sell: "Sold" }[x.kind]}</Badge>}<span className="text-sm text-muted hidden sm:block">{date(x.date)}</span><span className="font-semibold w-20 text-right">{money(x.amountInvested)}</span></li>)}</ul></Card>
            </div>
          )}
        </>
      )}</Load>
    </>
  );
}
