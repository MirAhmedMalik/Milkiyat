import { Eye, HandHeart, Scale, ArrowRight } from "lucide-react";
import { useApi } from "../lib/api";
import { usePrefs } from "../context/prefs";
import { pct } from "../lib/format";
import { Button, Card } from "../components/ui";
import Mosaic from "../components/Mosaic";

const IMG = "https://images.unsplash.com/photo-1613490493576-7fde63acd811?w=1200&q=75&auto=format&fit=crop";
const VALUES = [[Eye, "Open numbers", "Price, yield, occupancy and funding are on every listing, before you commit anything."], [Scale, "Honest about risk", "We show what could go wrong beside what could go right, and never call a projection a promise."], [HandHeart, "Open to everyone", "A $5 start means property is not only for people who already own some."]];

export default function About() {
  const { data } = useApi("/properties/insights");
  const { money } = usePrefs();
  return (
    <>
      <section className="wrap pt-14 grid lg:grid-cols-2 gap-12 items-center">
        <div><h1 className="text-[42px] sm:text-[58px] font-extrabold leading-[1.02]">Ownership should not need a fortune</h1><p className="text-lg text-muted mt-6 leading-relaxed">Milkiyat (<span className="font-urdu text-sm leading-none" lang="ur">ملکیت</span>) means ownership. It is the word on the deed. We think it should be within reach of people who cannot buy a whole house, so we split good properties into shares small enough for anyone.</p><div className="flex gap-3 mt-8"><Button to="/properties" size="lg">See properties<ArrowRight className="w-5 h-5" /></Button><Button to="/how-it-works" size="lg" variant="outline">How it works</Button></div></div>
        <div className="rounded-[26px] overflow-hidden bg-deep p-2"><Mosaic src={IMG} alt="A villa shown as a mosaic with some tiles lit" filled={150} cols={20} rows={15} className="w-full rounded-[20px]" /></div>
      </section>
      {data && <section className="wrap pt-16"><div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-line border border-line rounded-card overflow-hidden">{[[data.totals.properties, "properties listed"], [data.cities.length, "cities"], [money(data.totals.raised, { compact: true }), "raised in this demo"], [pct(data.totals.avgYield), "average projected yield"]].map(([v, l]) => <div key={l} className="bg-surface p-7"><p className="font-display font-extrabold text-4xl">{v}</p><p className="text-muted mt-1">{l}</p></div>)}</div></section>}
      <section className="wrap pt-20"><h2 className="text-[32px] font-extrabold mb-8">What we hold to</h2><div className="grid md:grid-cols-3 gap-5">{VALUES.map(([Icon, t, x]) => <Card key={t} className="p-7"><Icon className="w-7 h-7 text-brand" /><h3 className="font-bold text-xl mt-6">{t}</h3><p className="text-muted mt-2 leading-relaxed">{x}</p></Card>)}</div></section>
      <section className="wrap pt-20"><Card className="p-8 sm:p-10"><h2 className="text-2xl font-bold">Built with</h2><p className="text-muted mt-3 max-w-3xl leading-relaxed">This build was made for the DevNetwork [API + Cloud + AI] Hackathon 2026. Nutrient DWS reads identity documents, SerpApi gathers property headlines, and Resend delivers contact messages. Maps use OpenStreetMap data.</p></Card></section>
    </>
  );
}
