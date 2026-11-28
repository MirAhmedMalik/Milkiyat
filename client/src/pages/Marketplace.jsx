import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Repeat2, ArrowDown, ArrowUp, Tag } from "lucide-react";
import { api, useApi, useAction } from "../lib/api";
import { useAuth } from "../context/auth";
import { usePrefs } from "../context/prefs";
import { ago, pct, share } from "../lib/format";
import { Badge, Button, Card, Empty, ErrorBox, Load, Modal, PageHeader, Select, Skeletons } from "../components/ui";
import { Photo } from "../components/PropertyCard";

export default function Marketplace() {
  const q = useApi("/listings");
  const { user } = useAuth();
  const { money } = usePrefs();
  const navigate = useNavigate();
  const [city, setCity] = useState("");
  const [sort, setSort] = useState("new");
  const [sel, setSel] = useState(null);
  const buy = useAction(() => api(`/listings/${sel.id}/buy`, { method: "POST" }), { quiet: true, success: "Shares purchased. They are in your portfolio.", onSuccess: () => setSel(null) });
  const all = q.data || [];
  const cities = [...new Set(all.map((l) => l.property.city))].sort();
  const list = all.filter((l) => !city || l.property.city === city).sort({ new: (a, b) => new Date(b.createdAt) - new Date(a.createdAt), discount: (a, b) => a.premium - b.premium, yield: (a, b) => b.effectiveYield - a.effectiveYield, low: (a, b) => a.askPrice - b.askPrice }[sort]);
  const short = sel && user && user.walletBalance < sel.askPrice;

  return (
    <div className="wrap py-12">
      <PageHeader title="Resale market" text="Buy shares from investors who want to sell, sometimes below face value. Rent starts from the next full month." actions={<Button to="/dashboard/listings" variant="outline"><Tag className="w-4 h-4" />Sell my shares</Button>} />
      <div className="flex gap-3 mb-6 max-w-xl"><Select label="City" className="flex-1" value={city} onChange={(e) => setCity(e.target.value)} options={[["", "All cities"], ...cities]} /><Select label="Sort by" className="flex-1" value={sort} onChange={(e) => setSort(e.target.value)} options={[["new", "Newest"], ["discount", "Biggest discount"], ["yield", "Highest yield"], ["low", "Lowest price"]]} /></div>
      <Load q={q} skeleton={<div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6"><Skeletons n={6} className="h-80" /></div>}>
        {() => list.length === 0 ? <Empty icon={Repeat2} title="No shares for sale right now" text="Check back soon, or invest directly in a listing." action={<Button to="/properties">Browse properties</Button>} /> : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {list.map((l, i) => (
              <Card key={l.id} className="overflow-hidden animate-rise flex flex-col" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                <div className="relative h-36"><Photo src={l.property.imageUrl} alt="" className="w-full h-full" /><Badge tone="solid" className="absolute left-3 top-3">{l.property.city}</Badge></div>
                <div className="p-5 flex-1 flex flex-col">
                  <Link to={`/property/${l.property.id}`} className="font-display font-bold text-lg leading-snug hover:text-brand">{l.property.title.split(" — ")[0]}</Link>
                  <div className="flex items-end justify-between mt-4"><div><p className="text-sm text-muted">Asking price</p><p className="font-display font-extrabold text-[28px] leading-none mt-1">{money(l.askPrice)}</p></div><Badge tone={l.premium <= 0 ? "good" : "warn"}>{l.premium <= 0 ? <ArrowDown className="w-3.5 h-3.5" /> : <ArrowUp className="w-3.5 h-3.5" />}{pct(Math.abs(l.premium))} {l.premium <= 0 ? "below" : "above"} face value</Badge></div>
                  <dl className="grid grid-cols-3 gap-3 mt-5 pt-4 border-t border-line text-sm">{[["Face value", money(l.units)], ["Share", share((l.units / l.property.priceTotal) * 100)], ["Yield on price", pct(l.effectiveYield)]].map(([k, v]) => <div key={k}><dt className="text-muted">{k}</dt><dd className="font-semibold mt-0.5">{v}</dd></div>)}</dl>
                  <div className="flex items-center justify-between mt-auto pt-5"><span className="text-xs text-muted">Listed {ago(l.createdAt)}</span>{user?.id === l.sellerId ? <Badge>Your listing</Badge> : <Button size="sm" onClick={() => (user ? (buy.reset(), setSel(l)) : navigate("/login", { state: { from: "/marketplace" } }))}>Buy shares</Button>}</div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Load>
      <Modal open={Boolean(sel)} onClose={() => setSel(null)} title="Buy these shares">
        {sel && <>
          <p className="font-display font-bold text-xl">{sel.property.title.split(" — ")[0]}</p>
          <dl className="mt-5 rounded-2xl bg-soft p-5 space-y-3">{[["You pay", money(sel.askPrice)], ["Face value you receive", money(sel.units)], ["Projected rent a month", money((sel.units * sel.property.expectedYield) / 1200, { cents: 2 })], ["Yield on what you pay", pct(sel.effectiveYield)], ["Your wallet", money(user?.walletBalance)]].map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
          {buy.isError && <div className="mt-4"><ErrorBox error={buy.error} /></div>}
          <div className="mt-6">{short ? <Button to="/dashboard/wallet" size="lg" className="w-full">Add funds first</Button> : buy.error?.status === 403 ? <Button to="/kyc" size="lg" className="w-full">Verify identity</Button> : <Button size="lg" className="w-full" loading={buy.isPending} onClick={() => buy.mutate()}>Buy for {money(sel.askPrice)}</Button>}</div>
        </>}
      </Modal>
    </div>
  );
}
