import { Link } from "react-router-dom";
import clsx from "clsx";

export const Star = ({ className }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <g fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round">
      <rect x="8" y="8" width="16" height="16" />
      <rect x="8" y="8" width="16" height="16" transform="rotate(45 16 16)" />
    </g>
    <rect x="12.5" y="12.5" width="7" height="7" fill="currentColor" />
  </svg>
);

export default function Logo({ light, className }) {
  return (
    <Link to="/" className={clsx("flex items-center gap-2 shrink-0", className)} aria-label="Milkiyat home">
      <Star className="w-8 h-8 text-gold" />
      <span className={clsx("font-display font-extrabold text-[22px] tracking-tight", light ? "text-white" : "text-ink")}>Milkiyat</span>
      <span className={clsx("font-urdu text-sm leading-none -mt-2 hidden sm:inline", light ? "text-white/60" : "text-muted")} lang="ur" aria-hidden="true">ملکیت</span>
    </Link>
  );
}
