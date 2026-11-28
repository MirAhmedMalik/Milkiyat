import { useState } from "react";
import { useApi } from "../lib/api";
import { useAuth } from "../context/auth";
import { usePrefs } from "../context/prefs";
import { Badge, Button, Card, Input, PageHeader, Tabs } from "../components/ui";

const SILVER_NISAB_G = 612.36;
const GOLD_NISAB_G = 87.48;

export default function Zakat() {
  const { user } = useAuth();
  const { money } = usePrefs();
  const d = useApi(user ? "/dashboard/me" : null);
  const [intent, setIntent] = useState("rent");
  const [basis, setBasis] = useState("silver");
  const [f, setF] = useState({ shares: "", cash: "", gold: "", other: "", debts: "", price: "" });
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const n = (v) => Math.max(0, Number(v) || 0);
  const stats = d.data?.stats;
  const shares = f.shares === "" ? stats?.totalInvested || 0 : n(f.shares);
  const cash = f.cash === "" ? stats?.walletBalance || 0 : n(f.cash);
  const assets = (intent === "trade" ? shares : 0) + cash + n(f.gold) + n(f.other);
  const net = Math.max(0, assets - n(f.debts));
  const nisab = n(f.price) * (basis === "silver" ? SILVER_NISAB_G : GOLD_NISAB_G);
  const known = nisab > 0;
  const due = known && net >= nisab ? net * 0.025 : 0;

  return (
    <div className="wrap py-12">
      <PageHeader title="Zakat calculator" text="Estimate the zakat due on your shares, rent and savings. Amounts are in US dollars." />
      <div className="grid lg:grid-cols-[1fr_380px] gap-6 items-start">
        <Card className="p-6 space-y-6">
          <div><p className="text-sm font-semibold mb-2">Why do you hold your property shares?</p><Tabs value={intent} onChange={setIntent} options={[["rent", "To earn rent"], ["trade", "To resell for profit"]]} /><p className="text-sm text-muted mt-3">{intent === "rent" ? "A common view is that zakat is due on rent you have saved, not on the property itself." : "A common view is that property held to resell counts at its market value."}</p></div>
          <div className="grid sm:grid-cols-2 gap-5">
            <Input label="Value of property shares" type="number" min="0" value={f.shares} placeholder={stats ? String(Math.round(stats.totalInvested)) : "0"} onChange={up("shares")} hint={stats ? "Filled from your portfolio" : undefined} disabled={intent === "rent"} />
            <Input label="Cash and saved rent" type="number" min="0" value={f.cash} placeholder={stats ? stats.walletBalance.toFixed(2) : "0"} onChange={up("cash")} hint={stats ? "Filled from your wallet" : undefined} />
            <Input label="Gold and silver value" type="number" min="0" value={f.gold} placeholder="0" onChange={up("gold")} />
            <Input label="Other savings and stock" type="number" min="0" value={f.other} placeholder="0" onChange={up("other")} />
            <Input label="Debts due now" type="number" min="0" value={f.debts} placeholder="0" onChange={up("debts")} />
            <Input label={`Price of ${basis} per gram today`} type="number" min="0" step="any" value={f.price} placeholder="Enter today's price" onChange={up("price")} hint="Sets the nisab threshold" />
          </div>
          <div><p className="text-sm font-semibold mb-2">Nisab based on</p><Tabs value={basis} onChange={(v) => { setBasis(v); setF({ ...f, price: "" }); }} options={[["silver", `Silver (${SILVER_NISAB_G} g)`], ["gold", `Gold (${GOLD_NISAB_G} g)`]]} /></div>
        </Card>
        <Card className="p-6 lg:sticky lg:top-24">
          <p className="text-muted">Estimated zakat due</p>
          <p className="font-display font-extrabold text-[44px] leading-none mt-2">{known ? money(due, { cents: 2 }) : "Add a price"}</p>
          <div className="mt-3">{known ? <Badge tone={net >= nisab ? "brand" : "neutral"}>{net >= nisab ? "Above nisab" : "Below nisab, nothing due"}</Badge> : <p className="text-sm text-muted">Enter today's {basis} price to set the nisab.</p>}</div>
          <dl className="mt-6 pt-5 border-t border-line space-y-3">{[["Counted assets", money(assets)], ["Debts", money(-n(f.debts))], ["Net amount", money(net)], ["Nisab", known ? money(nisab) : "Not set"], ["Rate", "2.5%"]].map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
          {!user && <Button to="/login" variant="outline" className="w-full mt-6">Log in to fill this in</Button>}
          <p className="text-xs text-muted mt-5 leading-relaxed">Rulings differ between schools, and the amounts must be held for one lunar year. Check with a scholar you trust before paying.</p>
        </Card>
      </div>
    </div>
  );
}
