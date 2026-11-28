import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, MapPin, Star, Share2, BellRing, ChevronLeft, ChevronRight, CircleCheck, CircleHelp, Wallet, ShieldCheck, MessageCircleQuestion, Lock } from "lucide-react";
import { api, useApi, useAction } from "../lib/api";
import { useAuth } from "../context/auth";
import { usePrefs } from "../context/prefs";
import { useCompare } from "../context/compare";
import { useToast } from "../context/toast";
import { ago, date, pct, photo, share } from "../lib/format";
import { riskOf } from "../lib/score";
import { Badge, Button, Card, Empty, ErrorBox, IconButton, Input, Modal, Progress, Select, Slider, Tabs, Textarea } from "../components/ui";
import PropertyCard, { CompareButton, Facts, HeartButton } from "../components/PropertyCard";
import { Bars, RankBars, Trend } from "../components/charts";
import Mosaic from "../components/Mosaic";
import AreaMap from "../components/AreaMap";

function Gallery({ p }) {
  const pics = p.gallery?.length ? p.gallery : [p.imageUrl].filter(Boolean);
  const [at, setAt] = useState(0);
  const [open, setOpen] = useState(false);
  if (!pics.length) return null;
  const step = (d) => setAt((at + d + pics.length) % pics.length);
  return (
    <>
      <div className="grid grid-cols-4 grid-rows-2 gap-2.5 rounded-[26px] overflow-hidden h-[300px] sm:h-[460px]">
        {pics.slice(0, 4).map((src, i) => (
          <button key={src} type="button" onClick={() => { setAt(i); setOpen(true); }} aria-label={`Open photo ${i + 1}`} className={`relative overflow-hidden group ${i === 0 ? (pics.length > 1 ? "col-span-4 sm:col-span-2 row-span-2" : "col-span-4 row-span-2") : i === 1 ? "hidden sm:block col-span-2" : "hidden sm:block"}`}>
            <img src={photo(src, i === 0 ? 1200 : 700)} alt={i === 0 ? p.title : ""} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
          </button>
        ))}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title={`Photo ${at + 1} of ${pics.length}`} wide>
        <div className="relative">
          <img src={photo(pics[at], 1400)} alt={p.title} className="w-full rounded-2xl max-h-[65vh] object-cover" />
          {pics.length > 1 && <><IconButton label="Previous photo" onClick={() => step(-1)} className="absolute left-3 top-1/2 -translate-y-1/2 !bg-white/90 !text-black"><ChevronLeft className="w-5 h-5" /></IconButton><IconButton label="Next photo" onClick={() => step(1)} className="absolute right-3 top-1/2 -translate-y-1/2 !bg-white/90 !text-black"><ChevronRight className="w-5 h-5" /></IconButton></>}
        </div>
        <p className="text-xs text-muted mt-3">Sample photos for demonstration.</p>
      </Modal>
    </>
  );
}

function InvestBox({ p }) {
  const { user } = useAuth();
  const { money } = usePrefs();
  const navigate = useNavigate();
  const cap = Math.max(0, p.remaining);
  const min = Math.min(p.minInvestment, cap || p.minInvestment);
  const [text, setText] = useState(String(Math.min(Math.max(min, 100), cap || 100)));
  const [confirm, setConfirm] = useState(false);
  const [done, setDone] = useState(null);
  const amount = Number(text) || 0;
  const closed = !p.available || cap <= 0;
  const sliderMax = Math.max(min, Math.min(cap, Math.max(1000, Math.ceil((user?.walletBalance || 0) / 100) * 100)));
  const owned = (amount / p.priceTotal) * 100;
  const error = !amount ? "Enter an amount" : amount < min ? `The minimum is ${money(min)}` : amount > cap ? `Only ${money(cap)} is left` : null;
  const short = user && amount > user.walletBalance;
  const buy = useAction(() => api(`/properties/${p.id}/invest`, { method: "POST", body: { amountInvested: amount } }), { quiet: true, onSuccess: () => { setConfirm(false); setDone(amount); } });
  const go = () => {
    if (!user) return navigate("/login", { state: { from: `/property/${p.id}` } });
    buy.reset();
    setConfirm(true);
  };

  return (
    <Card className="p-6">
      <div className="flex justify-between text-sm mb-2"><span className="font-semibold">{money(p.raised, { compact: true })} raised</span><span className="text-muted">of {money(p.priceTotal, { compact: true })}</span></div>
      <Progress value={p.percentFunded} tone="gold" className="!h-2.5" />
      <div className="flex justify-between text-sm text-muted mt-2"><span>{pct(p.percentFunded)} funded</span><span>{p.investorCount} investors</span></div>
      {closed ? (
        <div className="mt-6 rounded-2xl bg-soft p-5 text-center"><Lock className="w-6 h-6 mx-auto text-muted" /><p className="font-semibold mt-2">{p.available ? "Fully funded" : "Not open right now"}</p><p className="text-sm text-muted mt-1">Shares may still be for sale from other investors.</p><Button to="/marketplace" variant="outline" size="sm" className="mt-4">See resale market</Button></div>
      ) : (
        <>
          <Input label="Amount in US dollars" className="mt-6" type="number" inputMode="decimal" min={min} max={cap} step="any" value={text} onChange={(e) => setText(e.target.value)} inputClass="!h-14 !text-2xl font-display font-bold" error={text !== "" && error} />
          <Slider className="mt-4" min={min} max={sliderMax} step={1} value={Math.min(amount, sliderMax)} onChange={(v) => setText(String(v))} />
          <div className="flex gap-2 mt-4">{[50, 100, 250, 500].filter((x) => x >= min && x <= cap).map((x) => <button key={x} type="button" onClick={() => setText(String(x))} className={`flex-1 h-9 rounded-btn text-sm font-semibold border ${amount === x ? "border-brand bg-brand/10 text-brand" : "border-line hover:border-brand"}`}>${x}</button>)}</div>
          <dl className="mt-6 space-y-3 text-[15px]">
            {[["Your share", share(owned)], ["Projected rent a month", money((amount * p.expectedYield) / 1200, { cents: 2 })], ["Projected rent a year", money((amount * p.expectedYield) / 100, { cents: 2 })]].map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
          </dl>
          <Button size="lg" className="w-full mt-6" onClick={go} disabled={Boolean(error)}>{user ? "Review investment" : "Log in to invest"}</Button>
          {user && <p className="flex items-center justify-center gap-1.5 text-sm text-muted mt-3"><Wallet className="w-4 h-4" />Wallet: {money(user.walletBalance, { cents: 2 })} <Link to="/dashboard/wallet" className="link ml-1">Add funds</Link></p>}
          {user && user.kycStatus !== "verified" && <p className="text-xs text-muted text-center mt-2">Up to $500 in total until you <Link to="/kyc" className="link">verify your identity</Link>.</p>}
        </>
      )}
      <p className="text-xs text-muted text-center mt-4">Demo platform. No real money moves. Yields are projections and can change.</p>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Review your investment">
        <p className="font-display font-bold text-xl">{p.title.split(" — ")[0]}</p>
        <dl className="mt-5 rounded-2xl bg-soft p-5 space-y-3">{[["You invest", money(amount)], ["You will own", share(owned)], ["Projected rent a month", money((amount * p.expectedYield) / 1200, { cents: 2 })], ["Wallet after", money(Math.max(0, user?.walletBalance - amount))]].map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
        {buy.isError && <div className="mt-4"><ErrorBox error={buy.error} /></div>}
        {short && <p className="text-sm text-bad font-medium mt-4">You need {money(amount - user.walletBalance)} more in your wallet.</p>}
        <div className="flex gap-2 mt-6">{short ? <Button to="/dashboard/wallet" size="lg" className="flex-1">Add funds</Button> : buy.error?.status === 403 ? <Button to="/kyc" size="lg" className="flex-1">Verify identity</Button> : <Button size="lg" className="flex-1" loading={buy.isPending} onClick={() => buy.mutate()}>Confirm {money(amount)}</Button>}</div>
      </Modal>
      <Modal open={Boolean(done)} onClose={() => setDone(null)} title="Investment confirmed">
        <AnimatePresence>{done && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}><div className="rounded-2xl overflow-hidden"><Mosaic src={p.imageUrl} alt="Your tiles" cols={20} rows={10} filled={Math.max(4, Math.min(200, Math.round(done / 5)))} className="w-full" /></div></motion.div>}</AnimatePresence>
        <div className="flex gap-3 mt-5"><CircleCheck className="w-7 h-7 text-good shrink-0" /><div><p className="font-display font-bold text-xl">You own {share(((done || 0) / p.priceTotal) * 100)} more</p><p className="text-muted mt-1">Rent is paid for each full month you hold your shares.</p></div></div>
        <div className="grid grid-cols-2 gap-2 mt-6"><Button to="/dashboard/portfolio" variant="outline">My portfolio</Button><Button to="/dashboard/certificates">Certificate</Button></div>
      </Modal>
    </Card>
  );
}

function AlertModal({ p, open, onClose }) {
  const [type, setType] = useState("funding_above");
  const [threshold, setThreshold] = useState(90);
  const save = useAction(() => api("/alerts", { method: "POST", body: { type, propertyId: p.id, threshold: Number(threshold) } }), { success: "Alert created", onSuccess: onClose });
  return (
    <Modal open={open} onClose={onClose} title="Create an alert">
      <div className="space-y-4">
        <Select label="Tell me when" value={type} onChange={(e) => { setType(e.target.value); setThreshold(e.target.value === "funding_above" ? 90 : Math.ceil(p.expectedYield)); }} options={[["funding_above", "Funding reaches"], ["yield_above", "Projected yield reaches"]]} />
        <Input label="Percentage" type="number" min="1" max="100" step="0.5" value={threshold} onChange={(e) => setThreshold(e.target.value)} />
        <Button className="w-full" size="lg" loading={save.isPending} onClick={() => save.mutate()}>Create alert</Button>
      </div>
    </Modal>
  );
}

function Questions({ p }) {
  const { user } = useAuth();
  const q = useApi(`/properties/${p.id}/questions`);
  const [body, setBody] = useState("");
  const ask = useAction(() => api(`/properties/${p.id}/questions`, { method: "POST", body: { body } }), { success: "Question sent. We will notify you when it is answered.", onSuccess: () => setBody("") });
  return (
    <div className="space-y-5">
      {user ? <form onSubmit={(e) => { e.preventDefault(); ask.mutate(); }}><Textarea label="Ask about this property" rows={3} value={body} onChange={(e) => setBody(e.target.value)} maxLength={500} placeholder="For example: are service charges included?" /><Button type="submit" className="mt-3" loading={ask.isPending} disabled={body.trim().length < 8}>Send question</Button></form> : <p className="text-muted"><Link to="/login" state={{ from: `/property/${p.id}` }} className="link">Log in</Link> to ask a question.</p>}
      {q.data?.length === 0 && <Empty icon={MessageCircleQuestion} title="No questions yet" text="Be the first to ask." />}
      {q.data?.map((x) => (
        <div key={x.id} className="rounded-2xl border border-line p-5">
          <p className="font-semibold">{x.body}</p><p className="text-sm text-muted mt-1">{x.author}, {ago(x.createdAt)}</p>
          {x.answer ? <div className="mt-4 pl-4 border-l-2 border-gold"><p className="text-sm font-semibold text-gold-ink">Milkiyat team</p><p className="mt-1">{x.answer}</p></div> : <Badge className="mt-3">Waiting for an answer</Badge>}
        </div>
      ))}
    </div>
  );
}

export default function PropertyDetail() {
  const { id } = useParams();
  const q = useApi(`/properties/${id}`);
  const all = useApi("/properties");
  const hist = useApi(`/properties/${id}/history`);
  const resale = useApi("/listings");
  const { user } = useAuth();
  const { money } = usePrefs();
  const { viewed } = useCompare();
  const toast = useToast();
  const navigate = useNavigate();
  const [tab, setTab] = useState("overview");
  const [alertOpen, setAlertOpen] = useState(false);
  const p = q.data;
  useEffect(() => { if (p) { viewed(p.id); document.title = `${p.title.split(" — ")[0]} | Milkiyat`; } // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p?.id]);

  if (q.isPending) return <div className="wrap py-10 space-y-6"><div className="skeleton h-[460px] !rounded-[26px]" /><div className="skeleton h-10 w-1/2" /><div className="skeleton h-64 !rounded-card" /></div>;
  if (q.isError) return <div className="wrap py-16 space-y-5"><ErrorBox error={q.error} retry={q.refetch} /><Button to="/properties" variant="outline"><ArrowLeft className="w-4 h-4" />All properties</Button></div>;

  const [name] = p.title.split(" — ");
  const risk = riskOf(p);
  const others = (all.data || []).filter((x) => x.id !== p.id && x.available);
  const similar = others.map((x) => ({ x, s: (x.city === p.city ? 2 : 0) + (x.category === p.category ? 2 : 0) - Math.abs(x.expectedYield - p.expectedYield) / 3 })).sort((a, b) => b.s - a.s).slice(0, 3).map((o) => o.x);
  const forSale = (resale.data || []).filter((l) => l.property.id === p.id);
  const years = Array.from({ length: 10 }, (_, i) => ({ year: `Y${i + 1}`, rent: Math.round((1000 * p.expectedYield) / 100 * (i + 1)) }));
  const cityAvg = (all.data || []).filter((x) => x.city === p.city);
  const avg = cityAvg.length ? cityAvg.reduce((s, x) => s + x.expectedYield, 0) / cityAvg.length : p.expectedYield;
  const catAvg = (all.data || []).filter((x) => x.category === p.category);
  const avg2 = catAvg.length ? catAvg.reduce((s, x) => s + x.expectedYield, 0) / catAvg.length : p.expectedYield;
  const copy = async () => {
    try {
      if (navigator.share) await navigator.share({ title: name, url: window.location.href });
      else { await navigator.clipboard.writeText(window.location.href); toast("Link copied"); }
    } catch { /* closed by the user */ }
  };

  return (
    <div className="wrap py-8">
      <div className="flex items-center justify-between gap-3 mb-5">
        <Link to="/properties" className="flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft className="w-4 h-4" />All properties</Link>
        <div className="flex gap-2"><IconButton label="Share" onClick={copy} className="bg-surface border border-line"><Share2 className="w-[18px] h-[18px]" /></IconButton><IconButton label="Create an alert" onClick={() => (user ? setAlertOpen(true) : navigate("/login", { state: { from: `/property/${p.id}` } }))} className="bg-surface border border-line"><BellRing className="w-[18px] h-[18px]" /></IconButton><CompareButton id={p.id} className="border border-line" /><HeartButton id={p.id} className="border border-line" /></div>
      </div>
      <Gallery p={p} />
      <div className="grid lg:grid-cols-[1fr_380px] gap-10 mt-8 items-start">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2"><Badge tone="brand">{p.category}</Badge>{p.listingType === "Rent" && <Badge>Rental</Badge>}<Badge tone={risk.tone}>{risk.level} risk</Badge>{p.featured && <Badge tone="gold">Featured</Badge>}</div>
          <h1 className="text-[34px] sm:text-[44px] font-extrabold leading-[1.05] mt-4">{name}</h1>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-3 text-muted"><span className="flex items-center gap-1.5"><MapPin className="w-4 h-4" />{p.city}</span><span className="flex items-center gap-1.5"><Star className="w-4 h-4 fill-gold text-gold" />{p.rating}</span><Facts p={p} /></div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-line border border-line rounded-card overflow-hidden mt-8">
            {[["Projected yield", pct(p.expectedYield)], ["Total price", money(p.priceTotal, { compact: true })], ["Minimum", money(p.minInvestment)], [p.yearBuilt ? "Built" : "Price per ft²", p.yearBuilt || money(p.priceTotal / p.area)]].map(([k, v]) => <div key={k} className="bg-surface p-5"><p className="text-sm text-muted">{k}</p><p className="font-display font-bold text-2xl mt-1">{v}</p></div>)}
          </div>

          <Tabs className="mt-8" value={tab} onChange={setTab} options={[["overview", "Overview"], ["returns", "Returns"], ["risk", "Risk"], ["location", "Location"], ["questions", "Questions"]]} />
          <div className="mt-6 animate-rise" key={tab}>
            {tab === "overview" && (
              <div className="space-y-8">
                <p className="text-lg leading-relaxed">{p.description}</p>
                {p.amenities.length > 0 && <div><h2 className="font-bold text-xl mb-3">Amenities</h2><div className="flex flex-wrap gap-2">{p.amenities.map((a) => <span key={a} className="flex items-center gap-2 px-4 h-10 rounded-btn bg-surface border border-line font-medium"><CircleCheck className="w-4 h-4 text-good" />{a}</span>)}</div></div>}
                {hist.data?.length > 1 && <div><h2 className="font-bold text-xl mb-4">Funding so far</h2><Card className="p-5"><Trend data={hist.data} x="date" series={[{ key: "raised", name: "Raised" }]} fmt={(v) => money(v)} tickFmt={(v) => money(v, { compact: true })} labelFmt={(d) => date(d, { day: "numeric", month: "short" })} /></Card></div>}
                {forSale.length > 0 && <div><h2 className="font-bold text-xl mb-3">Shares for sale</h2><div className="space-y-2">{forSale.map((l) => <Link key={l.id} to="/marketplace" className="flex items-center justify-between rounded-2xl border border-line bg-surface p-4 hover:border-brand"><span className="font-semibold">{money(l.units)} of shares</span><span>{money(l.askPrice)} <Badge tone={l.premium <= 0 ? "good" : "warn"}>{l.premium > 0 ? "+" : ""}{pct(l.premium)}</Badge></span></Link>)}</div></div>}
              </div>
            )}
            {tab === "returns" && (
              <div className="space-y-6">
                <Card className="p-6"><h2 className="font-bold text-lg">Projected rent on {money(1000)}, added up</h2><p className="text-sm text-muted mt-1 mb-4">At today's projected yield, without reinvesting.</p><Bars data={years} x="year" y="rent" name="Total rent" fmt={(v) => money(v)} /></Card>
                <Card className="p-6"><h2 className="font-bold text-lg mb-5">How this yield compares</h2><RankBars data={[{ name: "This property", value: p.expectedYield }, { name: `${p.city} average`, value: avg }, { name: `${p.category} average`, value: avg2 }]} fmt={(v) => pct(v)} /></Card>
                <Button to={`/calculator?yield=${p.expectedYield}`} variant="outline">Open in calculator</Button>
              </div>
            )}
            {tab === "risk" && (
              <div className="space-y-4">
                <Card className="p-6"><div className="flex items-center gap-3"><ShieldCheck className="w-7 h-7 text-brand" /><div><h2 className="font-bold text-lg">{risk.level} risk reading</h2><p className="text-sm text-muted">Worked out from this listing's own data. A guide for comparing, not advice.</p></div></div></Card>
                {risk.factors.map((f) => <div key={f.name} className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-4"><span className="flex gap-1" aria-label={`Risk ${f.risk} of 3`}>{[1, 2, 3].map((n) => <span key={n} className={`w-2.5 h-7 rounded-[4px] ${n <= f.risk ? (f.risk === 1 ? "bg-good" : f.risk === 2 ? "bg-warn" : "bg-bad") : "bg-line"}`} />)}</span><span><span className="font-semibold block">{f.name}</span><span className="text-sm text-muted">{f.why}</span></span></div>)}
                <p className="flex items-center gap-2 text-sm text-muted"><CircleHelp className="w-4 h-4" /><Link to="/risk" className="link">Read about the risks of property investing</Link></p>
              </div>
            )}
            {tab === "location" && (p.lat ? <><div className="rounded-card overflow-hidden border border-line h-[420px]"><AreaMap points={[p]} scroll={false} className="w-full h-full" /></div><p className="text-sm text-muted mt-3">Approximate area, for demonstration.</p></> : <Empty icon={MapPin} title="No location yet" />)}
            {tab === "questions" && <Questions p={p} />}
          </div>
        </div>
        <div className="lg:sticky lg:top-24"><InvestBox key={p.id} p={p} /></div>
      </div>
      {similar.length > 0 && <section className="mt-20"><h2 className="text-[28px] font-extrabold mb-6">Similar properties</h2><div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">{similar.map((x, i) => <PropertyCard key={x.id} p={x} index={i} />)}</div></section>}
      <AlertModal p={p} open={alertOpen} onClose={() => setAlertOpen(false)} />
    </div>
  );
}
