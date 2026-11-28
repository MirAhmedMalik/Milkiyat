import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import clsx from "clsx";
import { Moon, Sun, Bell, LayoutDashboard, Wallet, User, Settings, LogOut, ShieldCheck, ChevronDown } from "lucide-react";
import { useAuth } from "../context/auth";
import { usePrefs } from "../context/prefs";
import { IconButton } from "./ui";

export function ThemeButton({ className }) {
  const { theme, toggleTheme } = usePrefs();
  return <IconButton label={theme === "dark" ? "Use light theme" : "Use dark theme"} onClick={toggleTheme} className={className}>{theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}</IconButton>;
}

export function CurrencyButton({ className }) {
  const { currency, toggleCurrency } = usePrefs();
  return <IconButton label={`Show prices in ${currency === "USD" ? "rupees" : "dollars"}`} onClick={toggleCurrency} className={clsx("!w-12 text-xs font-bold", className)}>{currency}</IconButton>;
}

export function BellButton({ className }) {
  const { unread } = useAuth();
  return (
    <Link to="/dashboard/notifications" aria-label={`Notifications, ${unread} unread`} className={clsx("relative w-10 h-10 grid place-items-center rounded-btn text-muted hover:text-ink hover:bg-soft", className)}>
      <Bell className="w-5 h-5" />
      {unread > 0 && <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-gold text-[#1d1400] text-[11px] font-bold grid place-items-center">{unread > 9 ? "9+" : unread}</span>}
    </Link>
  );
}

export const Avatar = ({ name, className }) => <span className={clsx("grid place-items-center rounded-[11px] bg-deep text-gold font-display font-bold shrink-0", className || "w-9 h-9")}>{name?.[0]?.toUpperCase() || "M"}</span>;

export function useOutside(onOut) {
  const ref = useRef(null);
  useEffect(() => {
    const f = (e) => { if (ref.current && !ref.current.contains(e.target)) onOut(); };
    const k = (e) => { if (e.key === "Escape") onOut(); };
    document.addEventListener("mousedown", f);
    document.addEventListener("keydown", k);
    return () => { document.removeEventListener("mousedown", f); document.removeEventListener("keydown", k); };
  });
  return ref;
}

export function UserMenu() {
  const { user, logout } = useAuth();
  const { money } = usePrefs();
  const [open, setOpen] = useState(false);
  const ref = useOutside(() => setOpen(false));
  const items = [["/dashboard", "Dashboard", LayoutDashboard], ["/dashboard/wallet", `Wallet: ${money(user.walletBalance)}`, Wallet], ["/dashboard/profile", "Profile", User], ["/dashboard/settings", "Settings", Settings]];
  if (user.role === "admin") items.push(["/admin", "Admin", ShieldCheck]);
  else if (user.kycStatus !== "verified") items.push(["/kyc", "Verify identity", ShieldCheck]);
  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Account menu" className="flex items-center gap-1.5 rounded-btn pr-1.5 hover:bg-soft transition-colors">
        <Avatar name={user.name} />
        <ChevronDown className={clsx("w-4 h-4 text-muted transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute right-0 top-12 w-64 bg-surface border border-line rounded-2xl shadow-pop p-2 z-50 animate-pop">
          <div className="px-3 py-2.5 mb-1 border-b border-line"><p className="font-semibold truncate">{user.name}</p><p className="text-sm text-muted truncate">{user.email}</p></div>
          {items.map(([to, label, Icon]) => <Link key={to} to={to} onClick={() => setOpen(false)} className="flex items-center gap-3 px-3 py-2.5 rounded-btn text-sm font-medium hover:bg-soft"><Icon className="w-4 h-4 text-muted" />{label}</Link>)}
          <button type="button" onClick={logout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-btn text-sm font-medium text-bad hover:bg-bad/10"><LogOut className="w-4 h-4" />Log out</button>
        </div>
      )}
    </div>
  );
}
