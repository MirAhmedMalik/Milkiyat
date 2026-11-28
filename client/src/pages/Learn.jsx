import { Link } from "react-router-dom";
import { CircleCheck, Clock, ArrowRight } from "lucide-react";
import { LESSONS, readDone } from "../lib/lessons";
import { Badge, Card, PageHeader, Progress } from "../components/ui";

export default function Learn() {
  const done = readDone();
  const count = LESSONS.filter((l) => done.includes(l.slug)).length;
  const next = LESSONS.find((l) => !done.includes(l.slug));
  return (
    <div className="wrap py-12">
      <PageHeader title="Milkiyat Academy" text="Short, plain lessons on property investing. Each ends with one question." />
      <div className="relative overflow-hidden rounded-card bg-deep text-white p-7 sm:p-9 mb-10 flex flex-col sm:flex-row sm:items-center gap-6 justify-between">
        <div className="khatam absolute inset-0 opacity-[.06]" />
        <div className="relative flex-1 max-w-md"><p className="font-display font-bold text-2xl">{count === LESSONS.length ? "All lessons complete" : `${count} of ${LESSONS.length} lessons done`}</p><Progress value={(count / LESSONS.length) * 100} tone="gold" className="mt-4 !bg-white/15" /></div>
        {next && <Link to={`/learn/${next.slug}`} className="relative inline-flex items-center justify-center gap-2 h-12 px-6 rounded-btn bg-gold text-[#1d1400] font-semibold">{count ? "Continue" : "Start learning"}<ArrowRight className="w-4 h-4" /></Link>}
      </div>
      {["Start here", "Next steps", "Go deeper"].map((level) => (
        <section key={level} className="mb-10"><h2 className="text-2xl font-bold mb-4">{level}</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">{LESSONS.filter((l) => l.level === level).map((l) => (
            <Card as={Link} key={l.slug} to={`/learn/${l.slug}`} className="p-6 block hover:shadow-lift hover:-translate-y-1 transition-all"><div className="flex items-center justify-between"><span className="flex items-center gap-1.5 text-sm text-muted"><Clock className="w-4 h-4" />{l.minutes} min</span>{done.includes(l.slug) && <Badge tone="good"><CircleCheck className="w-3.5 h-3.5" />Done</Badge>}</div><h3 className="font-bold text-xl mt-4">{l.title}</h3><p className="text-muted mt-2 line-clamp-2">{l.body[0][1]}</p></Card>
          ))}</div>
        </section>
      ))}
    </div>
  );
}
