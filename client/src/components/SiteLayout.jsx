import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import clsx from "clsx";
import { Search, Menu, X, ChevronDown } from "lucide-react";
import { useAuth } from "../context/auth";
import Logo, { Star } from "./Logo";
import { MENUS } from "./nav";
import { Button, IconButton } from "./ui";
import { BellButton, CurrencyButton, ThemeButton, UserMenu, useOutside } from "./controls";
import CommandPalette from "./CommandPalette";
import CompareBar from "./CompareBar";

function Dropdown({ menu }) {
  const [open, setOpen] = useState(false);
  const ref = useOutside(() => setOpen(false));
  const { pathname } = useLocation();
  const active = menu.items.some((i) => pathname.startsWith(i.to));
  useEffect(() => setOpen(false), [pathname]);
  return (
    <div ref={ref} className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={clsx("h-10 px-3.5 rounded-btn flex items-center gap-1 text-[15px] font-semibold transition-colors", active ? "text-brand" : "text-ink/80 hover:text-ink hover:bg-soft")}>
        {menu.label}<ChevronDown className={clsx("w-4 h-4 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute left-0 top-full pt-2 z-50">
          <div className="w-[320px] bg-surface border border-line rounded-[20px] shadow-pop p-2 animate-pop">
            {menu.items.map(({ to, label, text, icon: Icon }) => (
              <NavLink key={to} to={to} className={({ isActive }) => clsx("flex gap-3 p-3 rounded-2xl hover:bg-soft", isActive && "bg-soft")}>
                <span className="w-10 h-10 rounded-xl bg-brand/10 text-brand grid place-items-center shrink-0"><Icon className="w-5 h-5" /></span>
                <span><span className="block font-semibold">{label}</span><span className="block text-sm text-muted">{text}</span></span>
              </NavLink>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Header({ openSearch }) {
  const { user, loading } = useAuth();
  const [menu, setMenu] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setMenu(false), [pathname]);
  return (
    <header className="no-print sticky top-0 z-50 bg-bg/90 backdrop-blur-xl border-b border-line">
      <div className="wrap h-[68px] flex items-center gap-3">
        <Logo />
        <nav className="hidden lg:flex items-center gap-1 ml-5" aria-label="Main">
          {MENUS.map((m) => <Dropdown key={m.label} menu={m} />)}
          <NavLink to="/about" className={({ isActive }) => clsx("h-10 px-3.5 rounded-btn flex items-center text-[15px] font-semibold", isActive ? "text-brand" : "text-ink/80 hover:text-ink hover:bg-soft")}>About</NavLink>
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <button type="button" onClick={openSearch} className="hidden xl:flex items-center gap-2 h-10 w-56 px-3.5 mr-1 rounded-btn border border-line bg-surface text-muted text-sm hover:border-brand transition-colors"><Search className="w-4 h-4" />Search<kbd className="ml-auto text-xs border border-line rounded-md px-1.5 py-0.5">Ctrl K</kbd></button>
          <IconButton label="Search" onClick={openSearch} className="xl:hidden"><Search className="w-5 h-5" /></IconButton>
          <CurrencyButton className="hidden sm:grid" />
          <ThemeButton className="hidden sm:grid" />
          {user ? <><BellButton /><UserMenu /></> : !loading && <div className="hidden sm:flex gap-2 ml-1"><Button to="/login" variant="ghost" size="sm">Log in</Button><Button to="/signup" size="sm">Get started</Button></div>}
          <IconButton label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} onClick={() => setMenu(!menu)} className="lg:hidden text-ink">{menu ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}</IconButton>
        </div>
      </div>
      {menu && (
        <nav className="lg:hidden absolute inset-x-0 top-[68px] h-[calc(100dvh-68px)] overflow-y-auto bg-bg wrap py-5 animate-rise" aria-label="Mobile">
          {!user && <div className="grid grid-cols-2 gap-2 mb-5"><Button to="/login" variant="outline">Log in</Button><Button to="/signup">Get started</Button></div>}
          {MENUS.map((m) => (
            <div key={m.label} className="mb-5">
              <p className="text-sm font-semibold text-muted mb-1.5">{m.label}</p>
              {m.items.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} className="flex items-center gap-3 py-2.5 font-semibold"><Icon className="w-5 h-5 text-brand" />{label}</NavLink>)}
            </div>
          ))}
          <div className="flex items-center gap-2 pt-4 border-t border-line"><CurrencyButton className="border border-line" /><ThemeButton className="border border-line" /><Link to="/about" className="ml-auto font-semibold">About</Link><Link to="/contact" className="font-semibold ml-3">Contact</Link></div>
        </nav>
      )}
    </header>
  );
}

function Footer() {
  const { user } = useAuth();
  const cols = [...MENUS, { label: "Company", items: [{ to: "/about", label: "About" }, { to: "/contact", label: "Contact" }, { to: "/verify", label: "Check a certificate" }, { to: user ? "/dashboard" : "/signup", label: user ? "Dashboard" : "Create account" }] }];
  return (
    <footer className="no-print relative bg-deep text-white mt-24 overflow-hidden">
      <div className="khatam absolute inset-0 opacity-[.05]" />
      <div className="wrap relative py-16 grid grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr] gap-x-6 gap-y-10">
        <div className="col-span-2 lg:col-span-1">
          <Logo light />
          <p className="text-white/65 mt-4 max-w-[260px] leading-relaxed">Milkiyat means ownership. A little of it should be within everyone's reach.</p>
        </div>
        {cols.map((c) => (
          <div key={c.label}>
            <p className="font-semibold text-gold mb-3">{c.label}</p>
            <ul className="space-y-2.5">{c.items.map((i) => <li key={i.to}><Link to={i.to} className="text-white/70 hover:text-white">{i.label}</Link></li>)}</ul>
          </div>
        ))}
      </div>
      <div className="relative border-t border-white/10">
        <div className="wrap py-6 flex flex-col md:flex-row gap-3 justify-between text-sm text-white/55">
          <p>© {new Date().getFullYear()} Milkiyat. Built for the DevNetwork Hackathon 2026.</p>
          <p className="max-w-xl md:text-right">Demonstration platform. Listings, balances and payouts are simulated and no real money moves. Yields are projections, not promises.</p>
        </div>
      </div>
      <Star className="absolute -right-24 -bottom-24 w-96 h-96 text-white/[.04]" />
    </footer>
  );
}

export default function SiteLayout() {
  const [search, setSearch] = useState(false);
  const { pathname } = useLocation();
  return (
    <div className="min-h-dvh flex flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-[100] focus:top-3 focus:left-3 focus:bg-brand focus:text-brand-ink focus:px-4 focus:py-2 focus:rounded-btn">Skip to content</a>
      <Header openSearch={() => setSearch(true)} />
      <main id="main" className="flex-1"><Outlet /></main>
      {pathname !== "/map" && <Footer />}
      <CompareBar />
      <CommandPalette open={search} setOpen={setSearch} />
    </div>
  );
}
