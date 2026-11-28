import { useState } from "react";
import { Link } from "react-router-dom";
import clsx from "clsx";
import { GitCompareArrows, Plus, X, Trophy } from "lucide-react";
import { useApi } from "../lib/api";
import { useCompare } from "../context/compare";
import { usePrefs } from "../context/prefs";
import { pct } from "../lib/format";
import { riskOf } from "../lib/score";
import { Badge, Button, Card, Empty, IconButton, Input, Load, Modal, PageHeader } from "../components/ui";
import { MiniProperty, Photo } from "../components/PropertyCard";
import { RankBars } from "../components/charts";

export default function Compare() {
  const { ids, toggle, clear } = useCompare();
  const { money } = usePrefs();
  const q = useApi("/properties");
  const [pick, setPick] = useState(false);
  const [term, setTerm] = useState("");
  const list = ids.map((id) => q.data?.find((p) => p.id === id)).filter(Boolean);

  const rows = [
    ["Projected yield", (p) => pct(p.expectedYield), (p) => p.expectedYield, "max"],
    ["Minimum investment", (p) => money(p.minInvestment), (p) => p.minInvestment, "min"],
    ["Total price", (p) => money(p.priceTotal)],
    ["Price per ft²", (p) => money(p.priceTotal / p.area), (p) => p.priceTotal / p.area, "min"],
    ["Funded", (p) => pct(p.percentFunded), (p) => p.percentFunded, "max"],
    ["Investors", (p) => p.investorCount, (p) => p.investorCount, "max"],
    ["Occupancy", (p) => (p.category === "Residential Plot" ? "Not let" : `${p.occupancy}%`), (p) => p.occupancy, "max"],
    ["Risk reading", (p) => { const r = riskOf(p); return <Badge tone={r.tone}>{r.level}</Badge>; }, (p) => riskOf(p).score, "min"],
    ["Rating", (p) => p.rating, (p) => p.rating, "max"],
    ["Type", (p) => p.category],
    ["City", (p) => p.city],
    ["Area", (p) => `${p.area.toLocaleString()} ft²`],
    ["Bedrooms", (p) => p.bedrooms || "None"],
    ["Built", (p) => p.yearBuilt || "Not built"],
    ["Amenities", (p) => p.amenities.join(", ") || "None listed"],
  ];
  const options = (q.data || []).filter((p) => !ids.includes(p.id) && `${p.title} ${p.city}`.toLowerCase().includes(term.toLowerCase()));

  return (
    <div className="wrap py-12">
      <PageHeader title="Compare properties" text="Put up to four side by side. The best value in each row is marked." actions={list.length > 0 && <><Button variant="outline" onClick={clear}>Clear all</Button>{list.length < 4 && <Button onClick={() => setPick(true)}><Plus className="w-4 h-4" />Add property</Button>}</>} />
      <Load q={q}>{() => list.length === 0 ? <Empty icon={GitCompareArrows} title="Nothing to compare yet" text="Add properties here, or use the compare button on any listing." action={<Button onClick={() => setPick(true)}>Choose properties</Button>} /> : (
        <>
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead><tr><td className="w-40 p-4" />{list.map((p) => (
                <th key={p.id} scope="col" className="p-4 align-top font-normal min-w-[200px]">
                  <div className="relative"><Photo src={p.imageUrl} alt="" className="w-full h-32 rounded-2xl" /><IconButton label={`Remove ${p.title}`} onClick={() => toggle(p.id)} className="absolute top-2 right-2 !w-8 !h-8 !bg-white/90 !text-black"><X className="w-4 h-4" /></IconButton></div>
                  <Link to={`/property/${p.id}`} className="font-display font-bold text-lg leading-snug mt-3 block hover:text-brand">{p.title.split(" — ")[0]}</Link>
                </th>))}</tr></thead>
              <tbody>{rows.map(([label, show, val, best]) => {
                const vals = val && list.length > 1 ? list.map(val) : null;
                const top = vals && (best === "max" ? Math.max(...vals) : Math.min(...vals));
                const tie = vals && vals.every((v) => v === top);
                return <tr key={label} className="border-t border-line"><th scope="row" className="p-4 text-sm font-medium text-muted">{label}</th>{list.map((p, i) => { const win = vals && !tie && vals[i] === top; return <td key={p.id} className={clsx("p-4 align-top", win && "font-bold")}><span className="inline-flex items-center gap-2">{show(p)}{win && <Trophy className="w-4 h-4 text-gold-ink" aria-label="Best in this row" />}</span></td>; })}</tr>;
              })}</tbody>
              <tfoot><tr className="border-t border-line"><td />{list.map((p) => <td key={p.id} className="p-4"><Button to={`/property/${p.id}`} size="sm" className="w-full">View</Button></td>)}</tr></tfoot>
            </table>
          </Card>
          {list.length > 1 && <div className="grid md:grid-cols-2 gap-6 mt-6"><Card className="p-6"><h2 className="font-bold text-lg mb-5">Projected rent a year on {money(1000)}</h2><RankBars data={list.map((p) => ({ name: p.title.split(" — ")[0], value: p.expectedYield * 10 }))} fmt={(v) => money(v)} /></Card><Card className="p-6"><h2 className="font-bold text-lg mb-5">Funded so far</h2><RankBars data={list.map((p) => ({ name: p.title.split(" — ")[0], value: p.percentFunded }))} fmt={(v) => pct(v)} color="var(--c2)" /></Card></div>}
        </>
      )}</Load>
      <Modal open={pick} onClose={() => setPick(false)} title="Add a property">
        <Input label="Search" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Name or city" />
        <div className="mt-4 space-y-1 max-h-[46vh] overflow-y-auto">{options.slice(0, 20).map((p) => <button key={p.id} type="button" onClick={() => { toggle(p.id); if (ids.length >= 3) setPick(false); }} className="w-full text-left p-2 rounded-2xl hover:bg-soft"><MiniProperty p={p} right={<span className="font-semibold text-sm">{pct(p.expectedYield)}</span>} /></button>)}</div>
      </Modal>
    </div>
  );
}
