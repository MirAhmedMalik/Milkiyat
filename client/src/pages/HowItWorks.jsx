import { Wallet, Search, ShieldCheck, ChartPie, CalendarDays, Repeat2 } from "lucide-react";
import { Button, Card, PageHeader } from "../components/ui";

const STEPS = [
  [Search, "Find a property", "Browse, map, compare, or let the matcher suggest listings. Each page shows the price, yield, occupancy and a risk reading.", ["/properties", "Browse properties"]],
  [Wallet, "Add demo funds", "Put simulated money in your wallet. Nothing is charged, so you can try everything freely.", ["/dashboard/wallet", "Open wallet"]],
  [ShieldCheck, "Verify your identity", "You can invest up to $500 in total straight away. Verify your CNIC to remove that limit.", ["/kyc", "Verify identity"]],
  [ChartPie, "Buy your share", "Choose an amount. You see your exact share and projected rent before you confirm, and get a certificate after.", ["/dashboard/certificates", "See certificates"]],
  [CalendarDays, "Collect rent", "Rent is worked out for each full month you hold shares: your shares, times the yield, divided by twelve.", ["/dashboard/income", "See income"]],
  [Repeat2, "Sell when you like", "List your shares on the resale market at your own price. When someone buys, the money reaches your wallet.", ["/marketplace", "See resale market"]],
];

export default function HowItWorks() {
  return (
    <div className="wrap py-12">
      <PageHeader title="How Milkiyat works" text="Six steps, from looking around to selling your shares." />
      <ol className="grid md:grid-cols-2 gap-5">{STEPS.map(([Icon, title, text, [to, label]], i) => (
        <Card as="li" key={title} className="p-7 flex gap-5"><span className="w-12 h-12 rounded-2xl bg-deep text-gold grid place-items-center shrink-0 font-display font-bold text-xl">{i + 1}</span><div><h2 className="font-bold text-xl flex items-center gap-2"><Icon className="w-5 h-5 text-brand" />{title}</h2><p className="text-muted mt-2 leading-relaxed">{text}</p><Button to={to} variant="soft" size="sm" className="mt-4">{label}</Button></div></Card>
      ))}</ol>
    </div>
  );
}
