import { Link, useNavigate } from "react-router-dom";
import clsx from "clsx";
import { Heart, MapPin, BedDouble, Bath, Ruler, GitCompareArrows, Building2 } from "lucide-react";
import { api, useApi, useAction, queryClient } from "../lib/api";
import { useAuth } from "../context/auth";
import { usePrefs } from "../context/prefs";
import { useCompare } from "../context/compare";
import { photo, pct } from "../lib/format";
import { riskOf } from "../lib/score";
import { Badge, Progress } from "./ui";

export function Photo({ src, alt, w = 640, className }) {
  if (!src) return <div className={clsx("grid place-items-center bg-soft text-muted", className)}><Building2 className="w-8 h-8" /></div>;
  return <img src={photo(src, w)} alt={alt} loading="lazy" className={clsx("object-cover bg-soft", className)} />;
}

export function useSaved() {
  const { user } = useAuth();
  const q = useApi(user ? "/watchlist/ids" : null);
  return new Set(user ? q.data?.propertyIds || [] : []);
}

export function HeartButton({ id, className }) {
  const { user } = useAuth();
  const saved = useSaved().has(id);
  const navigate = useNavigate();
  const save = useAction((add) => api(`/watchlist/${id}`, { method: add ? "POST" : "DELETE" }), { success: (_, add) => (add ? "Saved to favorites" : "Removed from favorites") });
  const click = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) return navigate("/login", { state: { from: window.location.pathname } });
    queryClient.setQueryData(["/watchlist/ids"], (d) => ({ propertyIds: saved ? (d?.propertyIds || []).filter((x) => x !== id) : [...(d?.propertyIds || []), id] }));
    save.mutate(!saved);
  };
  return (
    <button type="button" onClick={click} aria-pressed={saved} aria-label={saved ? "Remove from favorites" : "Save to favorites"} className={clsx("w-10 h-10 grid place-items-center rounded-btn bg-white/90 text-[#0c1f1a] backdrop-blur hover:bg-white transition active:scale-90", className)}>
      <Heart className={clsx("w-[18px] h-[18px]", saved && "fill-[#d1495b] text-[#d1495b]")} />
    </button>
  );
}

export function CompareButton({ id, className }) {
  const { ids, toggle } = useCompare();
  const on = ids.includes(id);
  return (
    <button type="button" onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(id); }} aria-pressed={on} aria-label={on ? "Remove from comparison" : "Add to comparison"} title="Compare" className={clsx("w-10 h-10 grid place-items-center rounded-btn backdrop-blur transition active:scale-90", on ? "bg-gold text-[#1d1400]" : "bg-white/90 text-[#0c1f1a] hover:bg-white", className)}>
      <GitCompareArrows className="w-[18px] h-[18px]" />
    </button>
  );
}

export function Facts({ p, className }) {
  return (
    <div className={clsx("flex items-center gap-4 text-sm text-muted", className)}>
      {p.bedrooms > 0 && <span className="flex items-center gap-1.5"><BedDouble className="w-4 h-4" />{p.bedrooms}</span>}
      {p.bathrooms > 0 && <span className="flex items-center gap-1.5"><Bath className="w-4 h-4" />{p.bathrooms}</span>}
      <span className="flex items-center gap-1.5"><Ruler className="w-4 h-4" />{p.area.toLocaleString()} ft²</span>
    </div>
  );
}

export default function PropertyCard({ p, list, index = 0 }) {
  const { money } = usePrefs();
  const risk = riskOf(p);
  const full = p.percentFunded >= 99.999;
  const [name] = p.title.split(" — ");
  return (
    <Link to={`/property/${p.id}`} style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }} className={clsx("group animate-rise bg-surface border border-line rounded-card shadow-card overflow-hidden hover:shadow-lift hover:-translate-y-1 hover:border-brand/40 transition-all duration-300 flex", list ? "flex-col sm:flex-row" : "flex-col")}>
      <div className={clsx("relative overflow-hidden shrink-0", list ? "sm:w-64 aspect-[16/10] sm:aspect-auto" : "aspect-[16/11]")}>
        <Photo src={p.imageUrl} alt={name} className="w-full h-full transition-transform duration-700 group-hover:scale-105" />
        <div className="absolute inset-x-3 top-3 flex justify-between items-start">
          <div className="flex gap-1.5">
            {!p.available ? <Badge tone="solid">Closed</Badge> : full ? <Badge tone="solid">Fully funded</Badge> : p.featured && <Badge className="!bg-gold !text-[#1d1400]">Featured</Badge>}
          </div>
          <div className="flex gap-1.5"><CompareButton id={p.id} /><HeartButton id={p.id} /></div>
        </div>
        <span className="absolute left-3 bottom-3 rounded-xl bg-deep/90 backdrop-blur text-white px-3 py-1.5 leading-none"><b className="font-display text-lg">{pct(p.expectedYield)}</b><span className="text-xs text-white/75 ml-1.5">a year</span></span>
      </div>
      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 text-sm text-muted"><span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{p.city}</span><Badge tone={risk.tone}>{risk.level} risk</Badge></div>
        <h3 className="font-bold text-[19px] leading-snug mt-2 group-hover:text-brand transition-colors">{name}</h3>
        <Facts p={p} className="mt-2.5" />
        <div className="mt-auto pt-5">
          <div className="flex justify-between text-sm mb-2"><span className="text-muted">{p.percentFunded.toFixed(0)}% funded</span><span className="font-semibold">{money(p.priceTotal, { compact: true })}</span></div>
          <Progress value={p.percentFunded} />
          <div className="flex justify-between text-xs text-muted mt-2.5"><span>{p.investorCount} investors</span><span>From <b className="text-ink">{money(p.minInvestment)}</b></span></div>
        </div>
      </div>
    </Link>
  );
}

// Compact row used in pickers and side lists.
export function MiniProperty({ p, right, to, className }) {
  const body = (
    <>
      <Photo src={p.imageUrl} alt="" w={160} className="w-14 h-14 rounded-xl shrink-0" />
      <span className="min-w-0 flex-1"><span className="block font-semibold truncate">{p.title.split(" — ")[0]}</span><span className="block text-sm text-muted truncate">{p.city}</span></span>
      {right}
    </>
  );
  const cls = clsx("flex items-center gap-3", className);
  return to ? <Link to={to} className={clsx(cls, "hover:text-brand")}>{body}</Link> : <div className={cls}>{body}</div>;
}
