import { Building2, ChartLine, Clock, Landmark, Percent, Users } from "lucide-react";
import { Card, PageHeader, Button } from "../components/ui";

const RISKS = [
  [Percent, "Rent can fall", "A yield is a projection. Empty months, unpaid rent and repairs all reduce it."],
  [ChartLine, "Prices can fall", "Property values go down as well as up. You could get back less than you put in."],
  [Clock, "Selling can be slow", "The resale market needs a buyer. You may wait a long time or accept a lower price."],
  [Building2, "One building, one risk", "Fire, damage or a lost tenant affects everyone who owns that property. Spread your money."],
  [Landmark, "Rules can change", "Tax, ownership and investment rules in Pakistan may change and affect your return."],
  [Users, "Others decide", "You rely on the people who manage the property. You cannot direct them alone."],
];

export default function Risk() {
  return (
    <div className="wrap py-12">
      <PageHeader title="Know the risks" text="Property is not a savings account. Read this before you decide anything." />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">{RISKS.map(([Icon, t, x]) => <Card key={t} className="p-6"><Icon className="w-7 h-7 text-gold-ink" /><h2 className="font-bold text-xl mt-5">{t}</h2><p className="text-muted mt-2 leading-relaxed">{x}</p></Card>)}</div>
      <Card className="p-7 mt-8"><h2 className="font-bold text-xl">About this platform</h2><p className="text-muted mt-2 leading-relaxed max-w-3xl">Milkiyat is a hackathon demonstration. Listings, investors, balances and payouts are simulated. It is not a regulated investment service, it does not hold money, and nothing here is financial, legal, tax or religious advice.</p><Button to="/learn" variant="soft" className="mt-5">Learn more in the Academy</Button></Card>
    </div>
  );
}
