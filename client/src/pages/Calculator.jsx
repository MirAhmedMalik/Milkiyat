import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { usePrefs } from "../context/prefs";
import { Button, Card, PageHeader, Slider, Stat, Toggle } from "../components/ui";
import { Lines } from "../components/charts";
import { pct } from "../lib/format";

function project({ start, monthly, years, yieldPct, growth, reinvest, bank }) {
  let value = start, cash = 0, put = start, saved = start, rentTotal = 0;
  const rows = [{ year: 0, property: start, savings: start, paid: start }];
  for (let m = 1; m <= years * 12; m++) {
    const rent = (value * yieldPct) / 1200;
    rentTotal += rent;
    value *= 1 + growth / 1200;
    if (reinvest) value += rent; else cash += rent;
    value += monthly;
    saved = saved * (1 + bank / 1200) + monthly;
    put += monthly;
    if (m % 12 === 0) rows.push({ year: m / 12, property: Math.round(value + cash), savings: Math.round(saved), paid: Math.round(put) });
  }
  return { rows, total: value + cash, put, rentTotal, saved };
}

export default function Calculator() {
  const [params] = useSearchParams();
  const { money } = usePrefs();
  const [s, set] = useState({ start: 1000, monthly: 100, years: 10, yieldPct: Math.min(15, Math.max(0, Number(params.get("yield")) || 9)), growth: 3, bank: 5, inflation: 6, reinvest: true });
  const up = (k) => (v) => set((x) => ({ ...x, [k]: v }));
  const r = useMemo(() => project(s), [s]);
  const real = r.total / (1 + s.inflation / 100) ** s.years;
  return (
    <div className="wrap py-12">
      <PageHeader title="Returns calculator" text="See how rent, growth and time work together. Change any number and the projection follows." />
      <div className="grid lg:grid-cols-[360px_1fr] gap-6 items-start">
        <Card className="p-6 space-y-7">
          <Slider label="Starting amount" min={5} max={25000} step={5} value={s.start} onChange={up("start")} display={money(s.start)} />
          <Slider label="Added each month" min={0} max={2000} step={10} value={s.monthly} onChange={up("monthly")} display={money(s.monthly)} />
          <Slider label="Years" min={1} max={30} value={s.years} onChange={up("years")} display={s.years} />
          <Slider label="Rental yield" min={0} max={15} step={0.1} value={s.yieldPct} onChange={up("yieldPct")} display={pct(s.yieldPct)} />
          <Slider label="Property growth" min={-5} max={15} step={0.5} value={s.growth} onChange={up("growth")} display={pct(s.growth)} />
          <Slider label="Savings account rate" min={0} max={20} step={0.5} value={s.bank} onChange={up("bank")} display={pct(s.bank)} />
          <Slider label="Inflation" min={0} max={30} step={0.5} value={s.inflation} onChange={up("inflation")} display={pct(s.inflation)} />
          <Toggle label="Reinvest rent" hint="Buy more shares with each payout" checked={s.reinvest} onChange={up("reinvest")} />
        </Card>
        <div className="space-y-6 min-w-0">
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4"><Stat label={`After ${s.years} ${s.years === 1 ? "year" : "years"}`} value={money(r.total, { compact: true })} tone={r.total >= r.put ? "good" : "bad"} /><Stat label="You put in" value={money(r.put, { compact: true })} /><Stat label="Rent earned" value={money(r.rentTotal, { compact: true })} /><Stat label="In today's money" value={money(real, { compact: true })} sub="After inflation" /></div>
          <Card className="p-6"><h2 className="font-bold text-lg mb-4">Growth over time</h2><Lines data={r.rows} x="year" series={[{ key: "property", name: "Property" }, { key: "savings", name: "Savings account" }, { key: "paid", name: "Money put in" }]} fmt={(v) => money(v)} tickFmt={(v) => money(v, { compact: true })} labelFmt={(y) => `Year ${y}`} height={320} /></Card>
          <Card className="overflow-x-auto"><table className="w-full min-w-[460px] text-left"><thead><tr className="text-sm text-muted">{["Year", "Put in", "Savings account", "Property"].map((h) => <th key={h} scope="col" className="p-4 font-medium">{h}</th>)}</tr></thead><tbody>{r.rows.filter((x) => x.year > 0 && (s.years <= 10 || x.year % 5 === 0 || x.year === s.years)).map((x) => <tr key={x.year} className="border-t border-line"><td className="p-4">{x.year}</td><td className="p-4">{money(x.paid)}</td><td className="p-4">{money(x.savings)}</td><td className="p-4 font-semibold">{money(x.property)}</td></tr>)}</tbody></table></Card>
          <div className="flex flex-wrap items-center justify-between gap-4"><p className="text-sm text-muted max-w-xl">An illustration using constant rates. Real yields and prices go up and down, and you can lose money.</p><Button to="/properties">Browse properties</Button></div>
        </div>
      </div>
    </div>
  );
}
