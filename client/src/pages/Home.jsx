import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowRight, Wallet, ChartPie, CalendarDays, Repeat2, Compass, Calculator, Map, Target, Zap, HandCoins, BadgeCheck, GraduationCap } from "lucide-react";
import { useApi } from "../lib/api";
import { usePrefs } from "../context/prefs";
import { useAuth } from "../context/auth";
import { useCompare } from "../context/compare";
import { pct } from "../lib/format";
import { Button, Slider, Skeletons, Load } from "../components/ui";
import Mosaic from "../components/Mosaic";
import PropertyCard from "../components/PropertyCard";

const COLS = 20, ROWS = 15, TILE = 5;
const HERO = "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&q=75&auto=format&fit=crop";

function HeroMosaic({ property }) {
  const { money } = usePrefs();
  const [amount, setAmount] = useState(350);
  const y = property?.expectedYield ?? 9.2;
  return (
    <div className="relative">
      <div className="rounded-[26px] overflow-hidden bg-[#042119] p-2 border border-white/10 shadow-pop">
        <Mosaic src={property?.imageUrl || HERO} alt={`${amount / TILE} of ${COLS * ROWS} tiles lit, one for every ${TILE} dollars`} cols={COLS} rows={ROWS} filled={amount / TILE} className="w-full rounded-[20px] block" />
      </div>
      <div className="mt-5 px-1">
        <Slider deep label="If you invest" min={5} max={COLS * ROWS * TILE} step={5} value={amount} onChange={setAmount} display={money(amount)} />
        <div className="grid grid-cols-3 gap-4 mt-5 text-white">
          <div><p className="font-display font-bold text-2xl">{amount / TILE}</p><p className="text-sm text-white/60">tiles of {money(TILE)}</p></div>
          <div><p className="font-display font-bold text-2xl">{money((amount * y) / 1200, { cents: 2 })}</p><p className="text-sm text-white/60">projected rent a month</p></div>
          <div><p className="font-display font-bold text-2xl">{pct(y)}</p><p className="text-sm text-white/60">projected yield a year</p></div>
        </div>
      </div>
    </div>
  );
}

const STEPS = [
  ["Pick a property", "Browse listings across eight cities. Filter, map and compare until one feels right.", Map],
  ["Buy your tiles", "Invest any amount from the listing's minimum. Your share and projected rent show before you confirm.", Wallet],
  ["Collect rent", "Payouts land in your wallet each month. Withdraw, reinvest, or sell your shares to another investor.", CalendarDays],
];

const FEATURES = [
  { to: "/match", title: "Property matcher", text: "Answer five questions and see which listings suit you, and why.", icon: Compass, big: true },
  { to: "/calculator", title: "Returns calculator", text: "Project rent, growth and reinvestment.", icon: Calculator },
  { to: "/marketplace", title: "Resale market", text: "Buy and sell shares with other investors.", icon: Repeat2 },
  { to: "/dashboard/goals", title: "Goals", text: "Save toward a home, Hajj or a wedding.", icon: Target },
  { to: "/dashboard/auto-invest", title: "Auto-invest", text: "Invest weekly or monthly by a rule you set.", icon: Zap },
  { to: "/zakat", title: "Zakat calculator", text: "Work out what is due on your portfolio.", icon: HandCoins },
  { to: "/dashboard/certificates", title: "Certificates", text: "Proof of your share with a scannable code.", icon: BadgeCheck },
  { to: "/learn", title: "Academy", text: "Learn property investing in short lessons.", icon: GraduationCap, big: true },
];

export default function Home() {
  const { money } = usePrefs();
  const { user } = useAuth();
  const { recent } = useCompare();
  const q = useApi("/properties");
  const ins = useApi("/properties/insights");
  const featured = (q.data || []).filter((p) => p.featured && p.available && p.percentFunded < 99.999);
  const seen = recent.map((id) => q.data?.find((p) => p.id === id)).filter(Boolean).slice(0, 4);
  const t = ins.data?.totals;

  return (
    <>
      <section className="relative bg-deep text-white overflow-hidden">
        <div className="khatam absolute inset-0 opacity-[.06]" />
        <div className="absolute -top-40 right-0 w-[700px] h-[700px] rounded-full bg-gold/10 blur-3xl" />
        <div className="wrap relative py-14 lg:py-20 grid lg:grid-cols-[1.02fr_1fr] gap-12 lg:gap-16 items-center">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
            <h1 className="text-[44px] sm:text-[62px] xl:text-[72px] leading-[.98] font-extrabold tracking-[-.04em]">Own Pakistan, <span className="text-gold">tile by tile.</span></h1>
            <p className="text-lg sm:text-xl text-white/75 mt-6 max-w-[520px] leading-relaxed">Buy a share of homes, offices and plots from {money(5)}. Earn your part of the rent every month, and sell when you like.</p>
            <div className="flex flex-wrap gap-3 mt-9">
              <Button to="/properties" variant="gold" size="lg">Explore properties<ArrowRight className="w-5 h-5" /></Button>
              <Button to={user ? "/dashboard" : "/signup"} variant="glass" size="lg">{user ? "My dashboard" : "Create free account"}</Button>
            </div>
            {t && (
              <dl className="flex flex-wrap gap-x-10 gap-y-5 mt-12 pt-8 border-t border-white/15">
                {[[t.properties, "properties"], [money(t.raised, { compact: true }), "raised so far"], [pct(t.avgYield), "average yield"]].map(([v, l]) => <div key={l}><dd className="font-display font-bold text-[28px] leading-none">{v}</dd><dt className="text-sm text-white/60 mt-2">{l}</dt></div>)}
              </dl>
            )}
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.1 }}><HeroMosaic property={featured[0]} /></motion.div>
        </div>
      </section>

      <section className="wrap pt-20">
        <div className="flex items-end justify-between gap-4 mb-8"><h2 className="text-[32px] sm:text-[40px] font-extrabold leading-tight">Featured properties</h2><Link to="/properties" className="link hidden sm:flex items-center gap-1.5">See all<ArrowRight className="w-4 h-4" /></Link></div>
        <Load q={q} skeleton={<div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6"><Skeletons n={3} className="h-[440px]" /></div>}>
          {() => <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">{featured.slice(0, 6).map((p, i) => <PropertyCard key={p.id} p={p} index={i} />)}</div>}
        </Load>
      </section>

      <section className="wrap pt-24">
        <h2 className="text-[32px] sm:text-[40px] font-extrabold leading-tight max-w-lg">From first dollar to first rent</h2>
        <ol className="grid md:grid-cols-3 gap-6 mt-10">
          {STEPS.map(([title, text, Icon], i) => (
            <li key={title} className="relative rounded-card bg-surface border border-line p-7">
              <div className="flex items-center justify-between"><span className="w-12 h-12 rounded-2xl bg-brand/10 text-brand grid place-items-center"><Icon className="w-6 h-6" /></span><span className="font-display font-extrabold text-5xl text-line">{i + 1}</span></div>
              <h3 className="font-bold text-xl mt-6">{title}</h3>
              <p className="text-muted mt-2 leading-relaxed">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap pt-24">
        <div className="grid lg:grid-cols-2 gap-4 items-end mb-8"><h2 className="text-[32px] sm:text-[40px] font-extrabold leading-tight">Everything you need to invest with a clear head</h2></div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {FEATURES.map(({ to, title, text, icon: Icon, big }) => (
            <Link key={to} to={to} className={`group rounded-card p-6 border transition-all hover:-translate-y-1 hover:shadow-lift ${big ? "lg:col-span-2 bg-deep border-deep text-white" : "bg-surface border-line"}`}>
              <Icon className={`w-7 h-7 ${big ? "text-gold" : "text-brand"}`} />
              <h3 className="font-bold text-lg mt-8">{title}</h3>
              <p className={`mt-1.5 ${big ? "text-white/70" : "text-muted"}`}>{text}</p>
            </Link>
          ))}
        </div>
      </section>

      {ins.data && (
        <section className="wrap pt-24">
          <div className="flex items-end justify-between gap-4 mb-8"><h2 className="text-[32px] sm:text-[40px] font-extrabold leading-tight">Invest by city</h2><Link to="/insights" className="link hidden sm:flex items-center gap-1.5">Market insights<ArrowRight className="w-4 h-4" /></Link></div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[...ins.data.cities].sort((a, b) => b.count - a.count).map((c) => (
              <Link key={c.name} to={`/properties?city=${encodeURIComponent(c.name)}`} className="group rounded-card bg-surface border border-line p-5 hover:border-brand transition-colors">
                <div className="flex justify-between items-start"><p className="font-display font-bold text-xl">{c.name}</p><ArrowRight className="w-5 h-5 text-muted group-hover:text-brand group-hover:translate-x-1 transition" /></div>
                <p className="text-muted text-sm mt-6">{c.count} {c.count === 1 ? "property" : "properties"}</p>
                <p className="font-semibold">{pct(c.avgYield)} average yield</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {seen.length > 0 && (
        <section className="wrap pt-24"><h2 className="text-[28px] font-extrabold mb-6">Recently viewed</h2><div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">{seen.map((p, i) => <PropertyCard key={p.id} p={p} index={i} />)}</div></section>
      )}

      {!user && (
        <section className="wrap pt-24">
          <div className="relative overflow-hidden rounded-[28px] bg-brand text-brand-ink p-8 sm:p-14">
            <div className="khatam absolute inset-0 opacity-10" />
            <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-8">
              <div><h2 className="text-[32px] sm:text-[42px] font-extrabold leading-tight max-w-lg">Your first tile costs less than lunch.</h2><p className="mt-3 opacity-85 text-lg">Open an account and try it with demo funds.</p></div>
              <Button to="/signup" variant="gold" size="lg" className="self-start md:self-auto"><ChartPie className="w-5 h-5" />Start investing</Button>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
