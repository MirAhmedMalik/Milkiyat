import { Suspense, useEffect, useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation } from "react-router-dom";
import clsx from "clsx";
import { Menu, X, Search, LayoutDashboard, ChartPie, Building2, Wallet, ArrowLeft, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/auth";
import { usePrefs } from "../context/prefs";
import Logo from "./Logo";
import { DASH, ADMIN } from "./nav";
import { Button, IconButton, ErrorBox } from "./ui";
import { BellButton, CurrencyButton, ThemeButton, UserMenu } from "./controls";
import CommandPalette from "./CommandPalette";

function Side({ groups, admin }) {
  const { user, unread } = useAuth();
  const { money } = usePrefs();
  return (
    <div className="h-full flex flex-col text-white">
      <div className="px-5 h-[68px] flex items-center shrink-0"><Logo light /></div>
      <nav className="flex-1 overflow-y-auto no-bar px-3 pb-4" aria-label="Dashboard">
        {groups.map((g) => (
          <div key={g.group} className="mt-4">
            <p className="px-3 text-xs font-semibold text-white/45 mb-1">{g.group}</p>
            {g.items.map(({ to, end, label, icon: Icon }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => clsx("flex items-center gap-3 h-10 px-3 rounded-btn text-[15px] font-medium transition-colors", isActive ? "bg-gold text-[#1d1400] font-semibold" : "text-white/75 hover:text-white hover:bg-white/10")}>
                <Icon className="w-[18px] h-[18px]" />{label}
                {to.endsWith("notifications") && unread > 0 && <span className="ml-auto text-xs font-bold bg-white/20 rounded-md px-1.5">{unread}</span>}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="p-3 shrink-0 space-y-2">
        {!admin && (
          <div className="rounded-2xl bg-white/[.08] p-4">
            <p className="text-xs text-white/60">Wallet balance</p>
            <p className="font-display font-bold text-xl mt-0.5">{money(user.walletBalance, { cents: 2 })}</p>
            <Button to="/dashboard/wallet" variant="gold" size="sm" className="w-full mt-3">Add funds</Button>
          </div>
        )}
        <Link to={admin ? "/dashboard" : "/properties"} className="flex items-center gap-2 px-3 py-2 text-sm text-white/65 hover:text-white"><ArrowLeft className="w-4 h-4" />{admin ? "My dashboard" : "Browse properties"}</Link>
        {!admin && user.role === "admin" && <Link to="/admin" className="flex items-center gap-2 px-3 py-2 text-sm text-gold hover:text-white"><ShieldCheck className="w-4 h-4" />Admin area</Link>}
      </div>
    </div>
  );
}

export default function AppShell({ admin }) {
  const { user, loading, offline } = useAuth();
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setDrawer(false), [pathname]);

  if (loading) return <div className="wrap py-12 space-y-5"><div className="skeleton h-10 w-64" /><div className="skeleton h-72 !rounded-card" /></div>;
  if (offline) return <div className="wrap py-16"><ErrorBox error={{ message: "Cannot reach the server. Check that it is running, then reload." }} retry={() => window.location.reload()} /></div>;
  if (!user) return <Navigate to="/login" state={{ from: pathname }} replace />;
  if (admin && user.role !== "admin") return <Navigate to="/dashboard" replace />;

  const groups = admin ? ADMIN : DASH;
  const tabs = [["/dashboard", "Home", LayoutDashboard, true], ["/dashboard/portfolio", "Portfolio", ChartPie], ["/properties", "Invest", Building2], ["/dashboard/wallet", "Wallet", Wallet]];
  return (
    <div className="min-h-dvh lg:pl-[248px]">
      <aside className="no-print hidden lg:block fixed inset-y-0 left-0 w-[248px] bg-deep z-40 overflow-hidden"><div className="khatam absolute inset-0 opacity-[.04]" /><div className="relative h-full"><Side groups={groups} admin={admin} /></div></aside>
      {drawer && (
        <div className="lg:hidden fixed inset-0 z-[60]">
          <div className="absolute inset-0 bg-black/50" onClick={() => setDrawer(false)} />
          <div className="relative w-[272px] max-w-[85%] h-full bg-deep animate-rise"><Side groups={groups} admin={admin} /><IconButton label="Close menu" onClick={() => setDrawer(false)} className="absolute top-3.5 right-3 !text-white hover:!bg-white/10"><X className="w-5 h-5" /></IconButton></div>
        </div>
      )}
      <header className="no-print sticky top-0 z-30 h-[68px] bg-bg/90 backdrop-blur-xl border-b border-line flex items-center gap-1 px-4 sm:px-8">
        <IconButton label="Open menu" onClick={() => setDrawer(true)} className="lg:hidden text-ink -ml-2"><Menu className="w-6 h-6" /></IconButton>
        <button type="button" onClick={() => setSearch(true)} className="flex items-center gap-2 h-10 flex-1 max-w-sm px-3.5 rounded-btn border border-line bg-surface text-muted text-sm hover:border-brand"><Search className="w-4 h-4 shrink-0" /><span className="truncate">Search anything</span><kbd className="ml-auto hidden sm:block text-xs border border-line rounded-md px-1.5 py-0.5">Ctrl K</kbd></button>
        <div className="ml-auto flex items-center gap-1"><CurrencyButton className="hidden sm:grid" /><ThemeButton className="hidden sm:grid" /><BellButton /><UserMenu /></div>
      </header>
      <main id="main" className="px-4 sm:px-8 py-8 pb-28 lg:pb-12 max-w-[1240px]">
        <Suspense fallback={<div className="space-y-5"><div className="skeleton h-10 w-64" /><div className="skeleton h-64 !rounded-card" /></div>}><Outlet /></Suspense>
      </main>
      {!admin && (
        <nav className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur border-t border-line grid grid-cols-4 pb-[env(safe-area-inset-bottom)]" aria-label="Quick">
          {tabs.map(([to, label, Icon, end]) => <NavLink key={to} to={to} end={end} className={({ isActive }) => clsx("py-2.5 flex flex-col items-center gap-1 text-xs font-semibold", isActive ? "text-brand" : "text-muted")}><Icon className="w-5 h-5" />{label}</NavLink>)}
        </nav>
      )}
      <CommandPalette open={search} setOpen={setSearch} />
    </div>
  );
}
