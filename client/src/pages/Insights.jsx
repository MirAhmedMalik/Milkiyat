import { useState } from "react";
import { Link } from "react-router-dom";
import { Building2, Coins, TrendingUp, Users } from "lucide-react";
import { useApi } from "../lib/api";
import { usePrefs } from "../context/prefs";
import { pct } from "../lib/format";
import { Button, Card, Load, PageHeader, Stat, Tabs } from "../components/ui";
import { RankBars } from "../components/charts";

export default function Insights() {
  const q = useApi("/properties/insights");
  const { money } = usePrefs();
  const [by, setBy] = useState("cities");
  return (
    <div className="wrap py-12">
      <PageHeader title="Market insights" text="Every number here is worked out from the live listings on Milkiyat." actions={<Button to="/news" variant="outline">Property news</Button>} />
      <Load q={q}>{(d) => {
        const rows = d[by];
        return (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8"><Stat label="Properties" value={d.totals.properties} icon={Building2} /><Stat label="Average yield" value={pct(d.totals.avgYield)} icon={TrendingUp} /><Stat label="Raised" value={money(d.totals.raised, { compact: true })} icon={Coins} /><Stat label="Investors" value={d.totals.investors} icon={Users} /></div>
            <Tabs value={by} onChange={setBy} options={[["cities", "By city"], ["categories", "By type"]]} />
            <div className="grid lg:grid-cols-2 gap-6 mt-6">
              <Card className="p-6"><h2 className="font-bold text-lg mb-5">Average projected yield</h2><RankBars data={rows.map((r) => ({ name: r.name, value: r.avgYield }))} fmt={(v) => pct(v)} /></Card>
              <Card className="p-6"><h2 className="font-bold text-lg mb-5">Average price per ft²</h2><RankBars data={[...rows].sort((a, b) => b.avgPerSqft - a.avgPerSqft).map((r) => ({ name: r.name, value: r.avgPerSqft }))} fmt={(v) => money(v)} color="var(--c2)" /></Card>
            </div>
            <Card className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[620px] text-left"><thead><tr className="text-sm text-muted">{[by === "cities" ? "City" : "Type", "Listings", "Average yield", "Average price", "Per ft²", "Funded"].map((h) => <th key={h} scope="col" className="p-4 font-medium">{h}</th>)}</tr></thead>
                <tbody>{rows.map((r) => <tr key={r.name} className="border-t border-line hover:bg-soft/60"><td className="p-4 font-semibold"><Link className="hover:text-brand" to={`/properties?${by === "cities" ? "city" : "type"}=${encodeURIComponent(r.name)}`}>{r.name}</Link></td><td className="p-4">{r.count}</td><td className="p-4">{pct(r.avgYield)}</td><td className="p-4">{money(r.avgPrice, { compact: true })}</td><td className="p-4">{money(r.avgPerSqft)}</td><td className="p-4">{pct(r.funded)}</td></tr>)}</tbody></table>
            </Card>
          </>
        );
      }}</Load>
    </div>
  );
}
