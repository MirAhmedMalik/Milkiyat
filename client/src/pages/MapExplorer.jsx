import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import clsx from "clsx";
import { useApi } from "../lib/api";
import { usePrefs } from "../context/prefs";
import { pct } from "../lib/format";
import { ErrorBox, Progress, Select } from "../components/ui";
import { Photo } from "../components/PropertyCard";
import AreaMap from "../components/AreaMap";

export default function MapExplorer() {
  const q = useApi("/properties");
  const { money } = usePrefs();
  const [city, setCity] = useState("");
  const [type, setType] = useState("");
  const [active, setActive] = useState(null);
  const [focus, setFocus] = useState(null);
  const all = useMemo(() => (q.data || []).filter((p) => p.lat && p.lng), [q.data]);
  const cities = [...new Set(all.map((p) => p.city))].sort();
  const types = [...new Set(all.map((p) => p.category))].sort();
  const list = useMemo(() => all.filter((p) => (!city || p.city === city) && (!type || p.category === type)), [all, city, type]);

  return (
    <div className="lg:h-[calc(100dvh-69px)] grid lg:grid-cols-[400px_1fr]">
      <div className="order-2 lg:order-1 flex flex-col min-h-0 border-r border-line bg-surface">
        <div className="p-5 border-b border-line">
          <h1 className="text-2xl font-extrabold">Map explorer</h1>
          <p className="text-sm text-muted mt-1 mb-4">{list.length} properties. Pins show the projected yield.</p>
          <div className="grid grid-cols-2 gap-3"><Select label="City" value={city} onChange={(e) => setCity(e.target.value)} options={[["", "All cities"], ...cities]} /><Select label="Type" value={type} onChange={(e) => setType(e.target.value)} options={[["", "All types"], ...types]} /></div>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {q.isError && <ErrorBox error={q.error} retry={q.refetch} />}
          {list.map((p) => (
            <div key={p.id} onMouseEnter={() => setActive(p.id)} className={clsx("flex gap-3 p-2.5 rounded-2xl transition-colors", active === p.id && "bg-soft")}>
              <button type="button" onClick={() => { setActive(p.id); setFocus({ lat: p.lat, lng: p.lng }); }} aria-label={`Show ${p.title} on the map`}><Photo src={p.imageUrl} alt="" w={240} className="w-24 h-20 rounded-xl" /></button>
              <Link to={`/property/${p.id}`} className="min-w-0 flex-1"><p className="font-semibold leading-snug line-clamp-2 hover:text-brand">{p.title.split(" — ")[0]}</p><p className="text-sm text-muted">{p.city}, {pct(p.expectedYield)} a year</p><Progress value={p.percentFunded} className="mt-2 !h-1.5" /></Link>
            </div>
          ))}
        </div>
      </div>
      <div className="order-1 lg:order-2 h-[52vh] lg:h-full relative isolate">
        <AreaMap className="w-full h-full" points={list} activeId={active} focus={focus} onPick={setActive} popup={(p) => (
          <Link to={`/property/${p.id}`} className="block w-[230px]"><Photo src={p.imageUrl} alt="" w={480} className="w-full h-28 rounded-xl" /><span className="block font-bold text-[15px] mt-2.5 leading-snug">{p.title.split(" — ")[0]}</span><span className="block text-[13px] mt-1">{pct(p.expectedYield)} a year, from {money(p.minInvestment)}</span></Link>
        )} />
      </div>
    </div>
  );
}
