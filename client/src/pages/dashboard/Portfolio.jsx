import { useState } from "react";
import { Link } from "react-router-dom";
import { ChartPie, TriangleAlert, Download } from "lucide-react";
import { useApi } from "../../lib/api";
import { usePrefs } from "../../context/prefs";
import { date, downloadCsv, monthName, pct, share } from "../../lib/format";
import { Badge, Button, Card, Empty, Load, Stat, Tabs } from "../../components/ui";
import { Donut, Trend } from "../../components/charts";
import { MiniProperty } from "../../components/PropertyCard";
import DashHead from "../../components/DashHead";

export default function Portfolio() {
  const q = useApi("/dashboard/me");
  const { money } = usePrefs();
  const [by, setBy] = useState("byCity");
  return (
    <>
      <DashHead title="Portfolio" text="Everything you own, and how it is spread."><Button variant="outline" disabled={!q.data?.holdings.length} onClick={() => downloadCsv("milkiyat-portfolio.csv", [["Property", "City", "Shares USD", "Ownership %", "Yield %", "Projected yearly rent USD", "Since"], ...q.data.holdings.map((h) => [h.title, h.city, h.units, h.percentOwnership.toFixed(6), h.expectedYield, h.annualIncome.toFixed(2), date(h.since)])])}><Download className="w-4 h-4" />CSV</Button></DashHead>
      <Load q={q}>{(d) => {
        if (!d.holdings.length) return <Empty icon={ChartPie} title="Nothing here yet" text="Your shares will appear after your first investment." action={<Button to="/properties">Browse properties</Button>} />;
        const total = d.stats.totalInvested;
        const top = d.holdings[0];
        const topCity = d.byCity[0];
        const warn = [];
        if (d.holdings.length > 1 && top.units / total > 0.5) warn.push(`${top.title.split(" — ")[0]} is ${pct((top.units / total) * 100, 0)} of your portfolio.`);
        if (d.byCity.length > 1 && topCity.value / total > 0.6) warn.push(`${topCity.name} is ${pct((topCity.value / total) * 100, 0)} of your portfolio.`);
        if (d.holdings.length < 3) warn.push("You own fewer than three properties, so one problem affects you more.");
        // 0 when everything is in one place, 100 when evenly spread over many.
        const hhi = d.holdings.reduce((s, h) => s + (h.units / total) ** 2, 0);
        const spread = Math.round((1 - hhi) * 100);
        return (
          <>
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6"><Stat label="Value of shares" value={money(total)} /><Stat label="Projected a year" value={money(d.stats.projectedAnnualIncome, { cents: 2 })} /><Stat label="Average yield" value={pct(d.stats.avgYield)} /><Stat label="Spread score" value={`${spread} / 100`} sub="Higher is more diversified" /></div>
            {warn.length > 0 && <div className="rounded-2xl bg-warn/10 p-5 mb-6 flex gap-3"><TriangleAlert className="w-5 h-5 text-warn shrink-0 mt-0.5" /><div><p className="font-semibold">Worth a look</p><ul className="text-muted mt-1">{warn.map((w) => <li key={w}>{w}</li>)}</ul></div></div>}
            <div className="grid xl:grid-cols-2 gap-6 mb-6">
              <Card className="p-6"><Tabs value={by} onChange={setBy} options={[["byCity", "City"], ["byCategory", "Type"]]} className="mb-6" /><Donut data={d[by]} fmt={(v) => money(v)} center={money(total, { compact: true })} label="total" /></Card>
              <Card className="p-6"><h2 className="font-bold text-lg mb-4">Rent received, added up</h2><Trend data={d.series} x="month" series={[{ key: "income", name: "Rent", color: "var(--c2)" }]} fmt={(v) => money(v, { cents: 2 })} tickFmt={(v) => money(v, { compact: true })} labelFmt={(m) => monthName(m)} height={230} /></Card>
            </div>
            <Card className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left"><thead><tr className="text-sm text-muted">{["Property", "Shares", "You own", "Yield", "Rent a year", "Since", ""].map((x) => <th key={x} scope="col" className="p-4 font-medium">{x}</th>)}</tr></thead>
                <tbody>{d.holdings.map((h) => <tr key={h.propertyId} className="border-t border-line"><td className="p-4 max-w-[260px]"><MiniProperty p={h} to={`/property/${h.propertyId}`} /></td><td className="p-4 font-semibold">{money(h.units)}{h.listed > 0 && <Badge tone="gold" className="ml-2">{money(h.listed)} on sale</Badge>}</td><td className="p-4">{share(h.percentOwnership)}</td><td className="p-4">{pct(h.expectedYield)}</td><td className="p-4">{money(h.annualIncome, { cents: 2 })}</td><td className="p-4 text-muted whitespace-nowrap">{date(h.since)}</td><td className="p-4"><Link to={`/dashboard/listings?sell=${h.propertyId}`} className="link text-sm">Sell</Link></td></tr>)}</tbody></table>
            </Card>
          </>
        );
      }}</Load>
    </>
  );
}
