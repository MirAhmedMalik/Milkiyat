import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import clsx from "clsx";
import { X, LoaderCircle, TriangleAlert, ChevronDown } from "lucide-react";

const VARIANTS = {
  primary: "bg-brand text-brand-ink hover:brightness-110 shadow-card",
  gold: "bg-gold text-[#1d1400] hover:brightness-105 shadow-card",
  outline: "border border-line bg-surface text-ink hover:border-brand hover:text-brand",
  ghost: "text-ink hover:bg-soft",
  soft: "bg-brand/10 text-brand hover:bg-brand/15",
  glass: "bg-white/10 text-white border border-white/25 hover:bg-white/20",
  danger: "bg-bad/10 text-bad hover:bg-bad/15",
};
const SIZES = { sm: "h-9 px-3.5 text-sm", md: "h-11 px-5 text-[15px]", lg: "h-[52px] px-7 text-base" };

export function Button({ to, href, variant = "primary", size = "md", loading, className, children, ...rest }) {
  const cls = clsx("inline-flex items-center justify-center gap-2 rounded-btn font-semibold whitespace-nowrap transition-all duration-150 active:scale-[.98] disabled:opacity-50 disabled:pointer-events-none", VARIANTS[variant], SIZES[size], className);
  if (to) return <Link to={to} className={cls} {...rest}>{children}</Link>;
  if (href) return <a href={href} className={cls} {...rest}>{children}</a>;
  return (
    <button type="button" className={cls} {...rest} disabled={rest.disabled || loading}>
      {loading && <LoaderCircle className="w-4 h-4 animate-spin" />}
      {children}
    </button>
  );
}

export function IconButton({ label, className, children, ...rest }) {
  return <button type="button" aria-label={label} title={label} className={clsx("w-10 h-10 grid place-items-center rounded-btn text-muted hover:text-ink hover:bg-soft transition-colors", className)} {...rest}>{children}</button>;
}

export const Card = ({ className, as: As = "div", ...rest }) => <As className={clsx("bg-surface border border-line rounded-card shadow-card", className)} {...rest} />;

const TONES = { neutral: "bg-soft text-muted", brand: "bg-brand/10 text-brand", gold: "bg-gold/15 text-gold-ink", good: "bg-good/10 text-good", bad: "bg-bad/10 text-bad", warn: "bg-warn/10 text-warn", solid: "bg-deep text-white" };
export const Badge = ({ tone = "neutral", className, ...rest }) => <span className={clsx("inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap", TONES[tone], className)} {...rest} />;

export function Field({ label, hint, error, children, className }) {
  const id = useId();
  const child = typeof children === "function" ? children(id) : children;
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-semibold mb-1.5">{label}</label>
      {child}
      {error ? <p className="text-xs text-bad mt-1.5 font-medium">{error}</p> : hint && <p className="text-xs text-muted mt-1.5">{hint}</p>}
    </div>
  );
}
export const Input = ({ label, hint, error, className, inputClass, ...rest }) => <Field {...{ label, hint, error, className }}>{(id) => <input id={id} className={clsx("field", inputClass)} {...rest} />}</Field>;
export const Textarea = ({ label, hint, error, className, rows = 4, ...rest }) => <Field {...{ label, hint, error, className }}>{(id) => <textarea id={id} rows={rows} className="field resize-y" {...rest} />}</Field>;
export const Select = ({ label, hint, className, options, ...rest }) => (
  <Field {...{ label, hint, className }}>{(id) => (
    <div className="relative">
      <select id={id} className="field appearance-none pr-9" {...rest}>
        {options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{l}</option>; })}
      </select>
      <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
    </div>
  )}</Field>
);

export function Slider({ label, value, min, max, step = 1, onChange, display, deep, className }) {
  const id = useId();
  const p = max > min ? ((Math.min(Math.max(value, min), max) - min) / (max - min)) * 100 : 0;
  return (
    <div className={className}>
      {label && (
        <div className="flex items-baseline justify-between gap-3 mb-2.5">
          <label htmlFor={id} className={clsx("text-sm font-semibold", deep && "text-white/80")}>{label}</label>
          <span className={clsx("font-display font-bold text-lg", deep && "text-white")}>{display ?? value}</span>
        </div>
      )}
      <input id={id} aria-label={label ? undefined : "Amount"} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className={clsx("slider", deep && "on-deep")} style={{ "--p": `${p}%` }} />
    </div>
  );
}

export function Toggle({ checked, onChange, label, hint }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="w-full flex items-center justify-between gap-4 text-left py-1">
      <span><span className="block text-sm font-semibold">{label}</span>{hint && <span className="block text-xs text-muted mt-0.5">{hint}</span>}</span>
      <span className={clsx("relative w-11 h-6 rounded-full shrink-0 transition-colors", checked ? "bg-brand" : "bg-line")}>
        <span className={clsx("absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform", checked && "translate-x-5")} />
      </span>
    </button>
  );
}

export function Tabs({ value, onChange, options, className }) {
  return (
    <div role="tablist" className={clsx("inline-flex gap-1 p-1 rounded-[14px] bg-soft max-w-full overflow-x-auto no-bar", className)}>
      {options.map(([v, l, n]) => (
        <button key={v} role="tab" type="button" aria-selected={value === v} onClick={() => onChange(v)} className={clsx("h-9 px-4 rounded-[10px] text-sm font-semibold whitespace-nowrap transition-colors", value === v ? "bg-surface text-ink shadow-card" : "text-muted hover:text-ink")}>
          {l}{n > 0 && <span className="ml-1.5 text-xs text-muted">{n}</span>}
        </button>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }) {
  const box = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement;
    const onKey = (e) => {
      if (e.key === "Escape") closeRef.current();
      if (e.key !== "Tab" || !box.current) return;
      const f = [...box.current.querySelectorAll("button,a[href],input,select,textarea")].filter((x) => !x.disabled);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    const first = box.current?.querySelector("input,select,textarea") || box.current?.querySelector("button");
    first?.focus();
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; prev?.focus?.(); };
  }, [open]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[70] grid place-items-end sm:place-items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="absolute inset-0 bg-[#03130e]/60 backdrop-blur-sm pointer-events-none" />
      <div ref={box} role="dialog" aria-modal="true" aria-label={title} className={clsx("relative w-full bg-surface border border-line rounded-t-[24px] sm:rounded-[24px] shadow-pop max-h-[92vh] overflow-y-auto animate-pop", wide ? "sm:max-w-3xl" : "sm:max-w-lg")}>
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 bg-surface border-b border-line">
          <h2 className="text-lg font-bold">{title}</h2>
          <IconButton label="Close" onClick={onClose}><X className="w-5 h-5" /></IconButton>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>,
    document.body
  );
}

export function Progress({ value, className, tone = "brand" }) {
  return (
    <div className={clsx("h-2 rounded-full bg-soft overflow-hidden", className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className={clsx("h-full rounded-full transition-[width] duration-700", tone === "gold" ? "bg-gold" : "bg-brand")} style={{ width: `${Math.min(100, Math.max(value > 0 ? 1.5 : 0, value))}%` }} />
    </div>
  );
}

export function Stat({ label, value, sub, icon: Icon, tone }) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-2 text-muted">
        <p className="text-sm font-medium">{label}</p>
        {Icon && <Icon className="w-[18px] h-[18px]" />}
      </div>
      <p className={clsx("font-display font-bold text-[26px] leading-tight mt-2", tone === "good" && "text-good", tone === "bad" && "text-bad")}>{value}</p>
      {sub && <p className="text-xs text-muted mt-1">{sub}</p>}
    </Card>
  );
}

export function PageHeader({ title, text, actions, eyebrow }) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
      <div className="max-w-2xl">
        {eyebrow && <p className="text-sm font-semibold text-gold-ink mb-2">{eyebrow}</p>}
        <h1 className="text-[32px] sm:text-[42px] leading-[1.08] font-extrabold">{title}</h1>
        {text && <p className="text-muted mt-3 text-[17px] leading-relaxed">{text}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function Empty({ icon: Icon, title, text, action }) {
  return (
    <div className="col-span-full text-center py-14 px-6 rounded-card border border-dashed border-line">
      {Icon && <span className="inline-grid place-items-center w-14 h-14 rounded-2xl bg-soft text-brand mb-4"><Icon className="w-6 h-6" /></span>}
      <p className="font-display font-bold text-lg">{title}</p>
      {text && <p className="text-muted text-sm mt-1.5 max-w-sm mx-auto">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export const ErrorBox = ({ error, retry }) => (
  <div className="rounded-card border border-bad/30 bg-bad/5 p-5 flex items-center gap-3 text-sm">
    <TriangleAlert className="w-5 h-5 text-bad shrink-0" />
    <p className="flex-1 font-medium">{error?.message || "Something went wrong."}</p>
    {retry && <Button size="sm" variant="outline" onClick={() => retry()}>Try again</Button>}
  </div>
);

export const Skeletons = ({ n = 6, className = "h-72" }) => Array.from({ length: n }, (_, i) => <div key={i} className={clsx("skeleton !rounded-card", className)} />);

// Shows loading, error or content for one query.
export function Load({ q, skeleton, children }) {
  if (q.isPending) return skeleton || <div className="space-y-4"><Skeletons n={3} className="h-28" /></div>;
  if (q.isError && !q.data) return <ErrorBox error={q.error} retry={q.refetch} />;
  return children(q.data);
}

export function useConfirm() {
  const [state, setState] = useState(null);
  const ask = (opts) => setState(opts);
  const node = (
    <Modal open={Boolean(state)} onClose={() => setState(null)} title={state?.title || ""}>
      <p className="text-muted">{state?.text}</p>
      <div className="flex gap-2 justify-end mt-6">
        <Button variant="outline" onClick={() => setState(null)}>Keep it</Button>
        <Button variant="danger" onClick={() => { state.onConfirm(); setState(null); }}>{state?.action || "Delete"}</Button>
      </div>
    </Modal>
  );
  return [ask, node];
}
