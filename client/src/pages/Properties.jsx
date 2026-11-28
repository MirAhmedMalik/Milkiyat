import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import clsx from "clsx";
import { Search, SlidersHorizontal, LayoutGrid, Rows3, SearchX, Map } from "lucide-react";
import { useApi } from "../lib/api";
import { usePrefs } from "../context/prefs";
import { riskOf } from "../lib/score";
import { Button, Card, Empty, Load, Modal, PageHeader, Select, Skeletons, Slider, Toggle, IconButton, Badge } from "../components/ui";
import PropertyCard from "../components/PropertyCard";

const CATEGORIES = ["Apartment", "House", "Villa", "Commercial Plot", "Residential Plot"];
const AMENITIES = ["Parking", "Security", "Balcony", "Garden", "Pool", "Furnished"];
const SORTS = [["recommended", "Recommended"], ["yield", "Highest yield"], ["funded", "Nearly funded"], ["low", "Lowest price"], ["high", "Highest price"], ["min", "Lowest minimum"], ["rating", "Top rated"]];

const Chip = ({ on, ...rest }) => <button type="button" aria-pressed={on} className={clsx("h-9 px-3.5 rounded-btn text-sm font-semibold border transition-colors", on ? "bg-brand text-brand-ink border-brand" : "bg-surface border-line text-muted hover:text-ink hover:border-brand")} {...rest} />;

function Filters({ get, set, cities, maxPrice }) {
  const { money } = usePrefs();
  const amen = get("amenities")?.split(",").filter(Boolean) || [];
  const Group = ({ title, children }) => <div><p className="text-sm font-semibold mb-2.5">{title}</p><div className="flex flex-wrap gap-2">{children}</div></div>;
  const price = Number(get("max")) || maxPrice;
  return (
    <div className="space-y-6">
      <Select label="City" value={get("city") || ""} onChange={(e) => set("city", e.target.value)} options={[["", "All cities"], ...cities]} />
      {Group({ title: "Property type", children: CATEGORIES.map((c) => <Chip key={c} on={get("type") === c} onClick={() => set("type", get("type") === c ? "" : c)}>{c}</Chip>) })}
      {Group({ title: "Risk reading", children: ["Lower", "Medium", "Higher"].map((r) => <Chip key={r} on={get("risk") === r} onClick={() => set("risk", get("risk") === r ? "" : r)}>{r}</Chip>) })}
      <Slider label="Property price up to" min={50000} max={maxPrice} step={10000} value={price} onChange={(v) => set("max", v >= maxPrice ? "" : v)} display={price >= maxPrice ? "Any" : money(price, { compact: true })} />
      <Slider label="Yield from" min={0} max={12} step={0.5} value={Number(get("yield")) || 0} onChange={(v) => set("yield", v || "")} display={Number(get("yield")) ? `${get("yield")}%` : "Any"} />
      <Slider label="Bedrooms" min={0} max={5} value={Number(get("beds")) || 0} onChange={(v) => set("beds", v || "")} display={Number(get("beds")) ? `${get("beds")}+` : "Any"} />
      {Group({ title: "Amenities", children: AMENITIES.map((a) => <Chip key={a} on={amen.includes(a)} onClick={() => set("amenities", (amen.includes(a) ? amen.filter((x) => x !== a) : [...amen, a]).join(","))}>{a}</Chip>) })}
      <div className="space-y-2 pt-1"><Toggle label="Open to invest only" checked={get("open") === "1"} onChange={(v) => set("open", v ? "1" : "")} /><Toggle label="Featured only" checked={get("featured") === "1"} onChange={(v) => set("featured", v ? "1" : "")} /></div>
    </div>
  );
}

export default function Properties() {
  const q = useApi("/properties");
  const [params, setParams] = useSearchParams();
  const [list, setList] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [shown, setShown] = useState(12);
  const get = (k) => params.get(k);
  // Filters live in the address, so they survive a refresh and can be shared.
  const set = (k, v) => {
    setParams((prev) => { const n = new URLSearchParams(prev); if (v === "" || v === null) n.delete(k); else n.set(k, v); return n; }, { replace: true, preventScrollReset: true });
    setShown(12);
  };

  const all = useMemo(() => q.data || [], [q.data]);
  const cities = useMemo(() => [...new Set(all.map((p) => p.city))].sort(), [all]);
  const maxPrice = useMemo(() => Math.ceil(Math.max(100000, ...all.map((p) => p.priceTotal)) / 10000) * 10000, [all]);

  const results = useMemo(() => {
    const g = (k) => params.get(k);
    const n = (g("q") || "").trim().toLowerCase();
    const amen = g("amenities")?.split(",").filter(Boolean) || [];
    const r = all.filter((p) =>
      (!n || [p.title, p.city, p.category, p.description || ""].some((s) => s.toLowerCase().includes(n))) &&
      (!g("city") || p.city === g("city")) && (!g("type") || p.category === g("type")) &&
      (!g("risk") || riskOf(p).level === g("risk")) && (!Number(g("max")) || p.priceTotal <= Number(g("max"))) &&
      p.expectedYield >= (Number(g("yield")) || 0) && p.bedrooms >= (Number(g("beds")) || 0) &&
      amen.every((a) => p.amenities.includes(a)) && (g("open") !== "1" || (p.available && p.percentFunded < 99.999)) && (g("featured") !== "1" || p.featured));
    const by = { yield: (a, b) => b.expectedYield - a.expectedYield, funded: (a, b) => (b.percentFunded >= 99.999 ? -1 : b.percentFunded) - (a.percentFunded >= 99.999 ? -1 : a.percentFunded), low: (a, b) => a.priceTotal - b.priceTotal, high: (a, b) => b.priceTotal - a.priceTotal, min: (a, b) => a.minInvestment - b.minInvestment, rating: (a, b) => b.rating - a.rating }[g("sort")];
    const openRank = (p) => (p.available && p.percentFunded < 99.999 ? 0 : 1);
    return by ? r.sort(by) : r.sort((a, b) => openRank(a) - openRank(b));
  }, [all, params]);

  const active = [...params.keys()].filter((k) => !["sort", "q"].includes(k)).length;
  const clear = () => setParams({}, { replace: true });
  const filterProps = { get, set, cities, maxPrice };

  return (
    <div className="wrap py-12">
      <PageHeader title="Find your next property" text="Every listing is open to fractional investors. Filter by what matters to you." actions={<Button to="/map" variant="outline"><Map className="w-4 h-4" />Map view</Button>} />
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1"><Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input aria-label="Search properties" value={get("q") || ""} onChange={(e) => set("q", e.target.value)} placeholder="Search by name, city or type" className="field !h-12 !pl-12" /></div>
        <div className="flex gap-2">
          <Button variant="outline" className="lg:hidden !h-12 flex-1" onClick={() => setDrawer(true)}><SlidersHorizontal className="w-4 h-4" />Filters{active > 0 && <Badge tone="brand">{active}</Badge>}</Button>
          <select aria-label="Sort by" value={get("sort") || "recommended"} onChange={(e) => set("sort", e.target.value === "recommended" ? "" : e.target.value)} className="field !h-12 flex-1 sm:w-48">{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          <div className="hidden sm:flex rounded-btn border border-line bg-surface p-1"><IconButton label="Grid view" onClick={() => setList(false)} className={clsx(!list && "bg-soft text-ink")}><LayoutGrid className="w-5 h-5" /></IconButton><IconButton label="List view" onClick={() => setList(true)} className={clsx(list && "bg-soft text-ink")}><Rows3 className="w-5 h-5" /></IconButton></div>
        </div>
      </div>
      <div className="grid lg:grid-cols-[280px_1fr] gap-8 items-start">
        <Card className="hidden lg:block p-6 sticky top-24 max-h-[calc(100vh-120px)] overflow-y-auto">
          <div className="flex justify-between items-center mb-5"><h2 className="font-bold text-lg">Filters</h2>{active > 0 && <button type="button" onClick={clear} className="link text-sm">Clear all</button>}</div>
          <Filters {...filterProps} />
        </Card>
        <div>
          <p className="text-sm text-muted mb-4" aria-live="polite">{q.isPending ? "Loading" : `${results.length} ${results.length === 1 ? "property" : "properties"}`}</p>
          <Load q={q} skeleton={<div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-6"><Skeletons n={6} className="h-[430px]" /></div>}>
            {() => results.length === 0 ? <Empty icon={SearchX} title="No properties match" text="Try a wider price range or fewer filters." action={<Button onClick={clear}>Clear filters</Button>} /> : (
              <>
                <div className={list ? "space-y-5" : "grid sm:grid-cols-2 xl:grid-cols-3 gap-6"}>{results.slice(0, shown).map((p, i) => <PropertyCard key={p.id} p={p} list={list} index={i % 12} />)}</div>
                {shown < results.length && <div className="text-center mt-10"><Button variant="outline" size="lg" onClick={() => setShown(shown + 12)}>Show more ({results.length - shown} left)</Button></div>}
              </>
            )}
          </Load>
        </div>
      </div>
      <Modal open={drawer} onClose={() => setDrawer(false)} title="Filters"><Filters {...filterProps} /><div className="flex gap-2 mt-8"><Button variant="outline" className="flex-1" onClick={clear}>Clear</Button><Button className="flex-1" onClick={() => setDrawer(false)}>Show {results.length}</Button></div></Modal>
    </div>
  );
}
