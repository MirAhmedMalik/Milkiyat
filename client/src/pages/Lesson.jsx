import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import clsx from "clsx";
import { ArrowLeft, ArrowRight, CircleCheck, CircleX } from "lucide-react";
import { LESSONS, markDone } from "../lib/lessons";
import { Button, Card } from "../components/ui";
import NotFound from "./NotFound";

export default function Lesson() {
  const { slug } = useParams();
  const i = LESSONS.findIndex((l) => l.slug === slug);
  const l = LESSONS[i];
  const [pick, setPick] = useState(null);
  useEffect(() => { if (l) document.title = `${l.title} | Milkiyat`; }, [l]);
  if (!l) return <NotFound />;
  const right = pick === l.quiz.answer;
  const next = LESSONS[i + 1];
  return (
    <article className="max-w-[720px] mx-auto px-4 sm:px-6 py-12">
      <Link to="/learn" className="flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink mb-6"><ArrowLeft className="w-4 h-4" />Academy</Link>
      <h1 className="text-[38px] sm:text-[48px] font-extrabold leading-[1.05]">{l.title}</h1>
      <p className="text-muted mt-3">Lesson {i + 1} of {LESSONS.length}, about {l.minutes} minutes</p>
      <div className="mt-10 space-y-8">{l.body.map(([h, t]) => <section key={h}><h2 className="text-2xl font-bold">{h}</h2><p className="text-lg leading-[1.7] mt-2">{t}</p></section>)}</div>
      <Card className="p-6 sm:p-8 mt-12">
        <h2 className="text-xl font-bold">{l.quiz.q}</h2>
        <div className="space-y-2.5 mt-5">{l.quiz.options.map((o, k) => <button key={o} type="button" disabled={right} onClick={() => { setPick(k); if (k === l.quiz.answer) markDone(l.slug); }} className={clsx("w-full flex items-center justify-between text-left p-4 rounded-2xl border font-medium transition-colors", pick === k ? (right ? "border-good bg-good/10" : "border-bad bg-bad/10") : "border-line hover:border-brand")}>{o}{pick === k && (right ? <CircleCheck className="w-5 h-5 text-good" /> : <CircleX className="w-5 h-5 text-bad" />)}</button>)}</div>
        {pick !== null && <p className="mt-4 font-medium" role="status">{right ? `Correct. ${l.quiz.why}` : "Not quite. Try another answer."}</p>}
        {right && <div className="mt-6">{next ? <Button to={`/learn/${next.slug}`}>Next: {next.title}<ArrowRight className="w-4 h-4" /></Button> : <Button to="/learn">Back to Academy</Button>}</div>}
      </Card>
    </article>
  );
}
