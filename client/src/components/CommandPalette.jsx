import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import clsx from "clsx";
import { Search, CornerDownLeft } from "lucide-react";
import { useApi } from "../lib/api";
import { useAuth } from "../context/auth";
import { MENUS, DASH, ADMIN } from "./nav";
import { Photo } from "./PropertyCard";
import { pct } from "../lib/format";

// Search across every property and page. Opens with Ctrl or Cmd + K.
export default function CommandPalette({ open, setOpen }) {
  const { user } = useAuth();
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const navigate = useNavigate();
  const listRef = useRef(null);
  const { data } = useApi(open ? "/properties" : null);

  useEffect(() => {
    const k = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((v) => !v); }
    };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [setOpen]);
  useEffect(() => { if (open) { setQ(""); setAt(0); } }, [open]);

  const results = useMemo(() => {
    const n = q.trim().toLowerCase();
    const pages = [...MENUS.flatMap((m) => m.items), ...(user ? DASH.flatMap((g) => g.items) : []), ...(user?.role === "admin" ? ADMIN[0].items.map((i) => ({ ...i, label: `Admin: ${i.label}` })) : [])];
    const hit = (s) => s.toLowerCase().includes(n);
    const props = (data || []).filter((p) => n && (hit(p.title) || hit(p.city) || hit(p.category))).slice(0, 6);
    return [
      ...pages.filter((p) => !n || hit(p.label) || hit(p.text || "")).slice(0, n ? 5 : 8).map((p) => ({ kind: "page", ...p })),
      ...props.map((p) => ({ kind: "property", to: `/property/${p.id}`, p })),
      ...(n ? [{ kind: "all", to: `/properties?q=${encodeURIComponent(q.trim())}` }] : []),
    ];
  }, [q, data, user]);

  if (!open) return null;
  const go = (r) => { if (r) { setOpen(false); navigate(r.to); } };
  const onKey = (e) => {
    if (e.key === "Escape") setOpen(false);
    if (e.key === "ArrowDown") { e.preventDefault(); setAt((i) => Math.min(i + 1, results.length - 1)); }
    if (e.key === "ArrowUp") { e.preventDefault(); setAt((i) => Math.max(i - 1, 0)); }
    if (e.key === "Enter") go(results[at]);
  };
  return createPortal(
    <div className="fixed inset-0 z-[80] flex justify-center items-start p-4 pt-[12vh]" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
      <div className="absolute inset-0 bg-[#03130e]/60 backdrop-blur-sm pointer-events-none" />
      <div role="dialog" aria-modal="true" aria-label="Search" className="relative w-full max-w-xl bg-surface border border-line rounded-[22px] shadow-pop overflow-hidden animate-pop" onKeyDown={onKey}>
        <div className="flex items-center gap-3 px-5 border-b border-line">
          <Search className="w-5 h-5 text-muted" />
          <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setAt(0); }} placeholder="Search properties, cities and pages" aria-label="Search" className="flex-1 h-14 bg-transparent outline-none text-base" style={{ outline: "none" }} />
          <kbd className="text-xs text-muted border border-line rounded-md px-1.5 py-0.5">Esc</kbd>
        </div>
        <div ref={listRef} className="max-h-[52vh] overflow-y-auto p-2">
          {results.map((r, i) => (
            <button key={r.to + r.kind} type="button" onMouseMove={() => setAt(i)} onClick={() => go(r)} className={clsx("w-full flex items-center gap-3 px-3 py-2.5 rounded-btn text-left", i === at && "bg-soft")}>
              {r.kind === "property" ? <Photo src={r.p.imageUrl} alt="" w={120} className="w-10 h-10 rounded-lg" /> : <span className="w-10 h-10 grid place-items-center rounded-lg bg-brand/10 text-brand">{r.kind === "page" ? <r.icon className="w-5 h-5" /> : <Search className="w-5 h-5" />}</span>}
              <span className="min-w-0 flex-1">
                <span className="block font-semibold truncate">{r.kind === "property" ? r.p.title.split(" — ")[0] : r.kind === "page" ? r.label : `See all results for "${q.trim()}"`}</span>
                {(r.text || r.p) && <span className="block text-sm text-muted truncate">{r.p ? `${r.p.city}, ${pct(r.p.expectedYield)} a year` : r.text}</span>}
              </span>
              {i === at && <CornerDownLeft className="w-4 h-4 text-muted" />}
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );
}
