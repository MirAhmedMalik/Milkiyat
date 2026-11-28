import { useState } from "react";
import { Download, Printer } from "lucide-react";
import { useApi } from "../../lib/api";
import { useAuth } from "../../context/auth";
import { usePrefs } from "../../context/prefs";
import { date, downloadCsv } from "../../lib/format";
import { Button, Card, Load, Slider } from "../../components/ui";
import Logo from "../../components/Logo";
import DashHead from "../../components/DashHead";

export default function Reports() {
  const { user } = useAuth();
  const { money } = usePrefs();
  const now = new Date().getFullYear();
  const first = new Date(user.createdAt).getFullYear();
  const years = Array.from({ length: now - first + 1 }, (_, i) => now - i);
  const [year, setYear] = useState(now);
  const [rate, setRate] = useState(0);
  const q = useApi(`/dashboard/report/${year}`);
  return (
    <>
      <DashHead title="Reports" text="A yearly statement you can print or download."><select aria-label="Year" className="field !w-28" value={year} onChange={(e) => setYear(Number(e.target.value))}>{years.map((y) => <option key={y}>{y}</option>)}</select><Button variant="outline" disabled={!q.data} onClick={() => downloadCsv(`milkiyat-${year}.csv`, [["Date", "Type", "Description", "Amount USD", "Balance USD"], ...q.data.transactions.map((t) => [date(t.createdAt), t.type, t.description, t.amount, t.balance])])}><Download className="w-4 h-4" />CSV</Button><Button onClick={() => window.print()}><Printer className="w-4 h-4" />Print</Button></DashHead>
      <Load q={q}>{(d) => (
        <div className="grid xl:grid-cols-[1fr_300px] gap-6 items-start">
          <Card className="p-6 sm:p-10">
            <div className="flex justify-between items-start border-b border-line pb-6"><Logo /><div className="text-right"><p className="font-display font-bold text-xl">Statement {d.year}</p><p className="text-sm text-muted">{d.user.name}</p><p className="text-sm text-muted">{d.user.email}</p></div></div>
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-6 py-7">{[["Deposited", d.totals.deposits], ["Invested", d.totals.invested], ["Rent earned", d.totals.rent], ["Resale sales", d.totals.sales], ["Bonuses", d.totals.bonus], ["Withdrawn", d.totals.withdrawals]].map(([k, v]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="font-display font-bold text-2xl">{money(v, { cents: 2 })}</dd></div>)}</dl>
            <h2 className="font-bold text-lg mt-2 mb-3">Rent by property</h2>
            {d.income.length === 0 ? <p className="text-muted">No rent in {d.year}.</p> : <table className="w-full text-left"><tbody>{d.income.map((i) => <tr key={i.title} className="border-t border-line"><td className="py-3 pr-4 font-medium">{i.title}</td><td className="py-3 text-right font-semibold">{money(i.rent, { cents: 2 })}</td></tr>)}</tbody></table>}
            <h2 className="font-bold text-lg mt-8 mb-3">Held today</h2>
            {d.holdings.length === 0 ? <p className="text-muted">No shares held.</p> : <table className="w-full text-left"><tbody>{d.holdings.map((h) => <tr key={h.propertyId} className="border-t border-line"><td className="py-3 pr-4 font-medium">{h.title}</td><td className="py-3 text-right font-semibold">{money(h.units)}</td></tr>)}</tbody></table>}
            <p className="text-xs text-muted mt-8">Demonstration statement. Simulated money only. Rent is shown in the month it was earned, and is paid at the start of the next.</p>
          </Card>
          <Card className="no-print p-6"><h2 className="font-bold text-lg">Set aside for tax</h2><p className="text-sm text-muted mt-1 mb-6">Enter the rate that applies to you.</p><Slider label="Rate" min={0} max={40} value={rate} onChange={setRate} display={`${rate}%`} /><p className="text-muted mt-6">On {money(d.totals.rent, { cents: 2 })} of rent</p><p className="font-display font-extrabold text-[34px]">{money((d.totals.rent * rate) / 100, { cents: 2 })}</p><p className="text-xs text-muted mt-3">A simple estimate. Ask a tax adviser about your own case.</p></Card>
        </div>
      )}</Load>
    </>
  );
}
