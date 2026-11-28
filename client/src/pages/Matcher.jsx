import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Check, RotateCcw } from "lucide-react";
import { api, useApi, queryClient } from "../lib/api";
import { useAuth } from "../context/auth";
import { riskOf } from "../lib/score";
import { Button, Card, Load, PageHeader, Progress } from "../components/ui";
import PropertyCard from "../components/PropertyCard";

const QUESTIONS = [
  { key: "goal", title: "What matters most to you?", options: [["income", "Steady monthly rent"], ["growth", "The highest projected yield"], ["safe", "Keeping risk low"]] },
  { key: "budget", title: "How much would you start with?", options: [["10", "Up to $10"], ["25", "Up to $25"], ["100", "$50 or more"]] },
  { key: "risk", title: "Your investment drops for a year. What do you do?", options: [["cautious", "Sell. I need to sleep at night"], ["balanced", "Wait and see"], ["growth", "Buy more while it is cheap"]] },
  { key: "type", title: "Which kind of property appeals most?", options: [["home", "Homes and apartments"], ["work", "Shops and offices"], ["land", "Plots of land"], ["any", "No preference"]] },
  { key: "city", title: "Where would you like to invest?", options: [["Lahore", "Lahore"], ["Karachi", "Karachi"], ["Islamabad", "Islamabad or Rawalpindi"], ["any", "Anywhere"]] },
];

function rank(list, a) {
  const want = { cautious: 1.4, balanced: 1.9, growth: 2.4 }[a.risk];
  const homes = ["Apartment", "House", "Villa"];
  return list.filter((p) => p.available && p.percentFunded < 99.999).map((p) => {
    const r = riskOf(p);
    const why = [];
    let s = 0;
    const fit = Math.max(0, 1 - Math.abs(r.score - want));
    s += fit * 30;
    if (fit > 0.6) why.push(`${r.level} risk suits your answers`);
    if (p.minInvestment <= Number(a.budget)) { s += 20; why.push(`Starts at $${p.minInvestment}`); }
    if (a.goal === "growth") { s += p.expectedYield * 2.2; if (p.expectedYield >= 10) why.push("High projected yield"); }
    if (a.goal === "income") { s += (p.occupancy - 80) * 1.1; if (p.occupancy >= 93) why.push(`${p.occupancy}% occupied`); }
    if (a.goal === "safe") s += (3 - r.score) * 14;
    const isType = a.type === "any" || (a.type === "home" && homes.includes(p.category)) || (a.type === "work" && p.category === "Commercial Plot") || (a.type === "land" && p.category === "Residential Plot");
    if (isType) { s += 22; if (a.type !== "any") why.push(p.category); }
    const near = a.city === "any" || p.city === a.city || (a.city === "Islamabad" && p.city === "Rawalpindi");
    if (near) { s += 18; if (a.city !== "any") why.push(`In ${p.city}`); }
    return { p, s, why };
  }).sort((x, y) => y.s - x.s).slice(0, 6);
}

export default function Matcher() {
  const q = useApi("/properties");
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const choose = (v) => {
    const cur = QUESTIONS[step];
    const next = { ...answers, [cur.key]: v };
    setAnswers(next);
    setStep(step + 1);
    if (cur.key === "risk" && user) api("/auth/me", { method: "PATCH", body: { riskProfile: v } }).then(() => queryClient.invalidateQueries({ queryKey: ["/auth/me"] })).catch(() => {});
  };
  const done = step >= QUESTIONS.length;
  const cur = QUESTIONS[step];

  return (
    <div className="wrap py-12">
      <PageHeader title={done ? "Your matches" : "Property matcher"} text={done ? "Ranked by how well each listing fits your answers. A starting point, not advice." : "Five quick questions. We rank every open listing against your answers."} actions={done && <Button variant="outline" onClick={() => { setStep(0); setAnswers({}); }}><RotateCcw className="w-4 h-4" />Start again</Button>} />
      {!done ? (
        <Card className="max-w-2xl mx-auto p-6 sm:p-10">
          <div className="flex items-center gap-4 mb-8"><Progress value={(step / QUESTIONS.length) * 100} className="flex-1" /><span className="text-sm text-muted">{step + 1} of {QUESTIONS.length}</span></div>
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.2 }}>
              <h2 className="text-[26px] font-bold leading-tight">{cur.title}</h2>
              <div className="space-y-3 mt-6">{cur.options.map(([v, l]) => <button key={v} type="button" onClick={() => choose(v)} className="w-full text-left p-5 rounded-2xl border border-line hover:border-brand hover:bg-brand/5 font-semibold transition-colors">{l}</button>)}</div>
            </motion.div>
          </AnimatePresence>
          {step > 0 && <Button variant="ghost" className="mt-6" onClick={() => setStep(step - 1)}><ArrowLeft className="w-4 h-4" />Back</Button>}
        </Card>
      ) : (
        <Load q={q}>{(list) => <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">{rank(list, answers).map(({ p, why }, i) => <div key={p.id}><div className="flex flex-wrap gap-x-3 gap-y-1 mb-3 min-h-[24px] text-sm font-semibold text-brand">{why.slice(0, 3).map((w) => <span key={w} className="flex items-center gap-1"><Check className="w-4 h-4" />{w}</span>)}</div><PropertyCard p={p} index={i} /></div>)}</div>}</Load>
      )}
    </div>
  );
}
