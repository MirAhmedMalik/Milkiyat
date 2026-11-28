import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, Search, MessageCircle, Mail, SearchX } from "lucide-react";
import { Button, Card, Empty, PageHeader } from "../components/ui";

const FAQ = [
  ["Getting started", [["Is this real money?", "No. Milkiyat is a demonstration. Balances, investments and payouts are simulated, and no bank or card is connected."], ["What is the smallest amount I can invest?", "Each listing sets its own minimum, starting at $5."], ["Do I need to verify my identity?", "Not to begin. You can invest up to $500 in total first. After that, verify your CNIC."], ["Can I see prices in rupees?", "Yes. Use the currency button in the top bar. Rupee prices use a fixed example rate."]]],
  ["Investing", [["How is my share worked out?", "Your amount divided by the property's total price."], ["What happens when a property is fully funded?", "It closes to new money. You can still buy from other investors on the resale market."], ["What is auto-invest?", "A plan that invests a set amount each week or month by a rule you choose. Pause or delete it at any time."], ["What does the risk reading mean?", "It is a simple guide made from the listing's own data: yield, occupancy, type, city and funding. It is not advice."]]],
  ["Rent and selling", [["When is rent paid?", "For each full calendar month you hold shares. It appears in your wallet at the start of the next month."], ["How do I sell my shares?", "Open My sales, choose a property and set your price between half and double face value."], ["Can I cancel a sale?", "Yes, at any time before someone buys."], ["How do I check a certificate?", "Scan its code or enter it on the Check a certificate page."]]],
  ["Account", [["Is my CNIC stored?", "Only its last four digits and a one-way fingerprint that stops the same CNIC being used twice. Uploaded photos are not saved on our server."], ["How do I change my password?", "Open Settings, then Security."], ["How do invites work?", "Share your link. When a friend makes a first investment, you both receive $5 of demo funds."]]],
];

export default function Help() {
  const [term, setTerm] = useState("");
  const n = term.trim().toLowerCase();
  const groups = FAQ.map(([g, items]) => [g, items.filter(([q, a]) => !n || `${q} ${a}`.toLowerCase().includes(n))]).filter(([, i]) => i.length);
  return (
    <div className="max-w-[860px] mx-auto px-4 sm:px-6 py-12">
      <PageHeader title="Help centre" text="Answers to the questions people ask most." />
      <div className="relative mb-10"><Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input aria-label="Search help" className="field !h-14 !pl-12 text-lg" placeholder="Search for an answer" value={term} onChange={(e) => setTerm(e.target.value)} /></div>
      {groups.length === 0 && <Empty icon={SearchX} title="No answers found" text="Try another word, or ask our team." />}
      {groups.map(([g, items]) => (
        <section key={g} className="mb-9"><h2 className="text-xl font-bold mb-3">{g}</h2><Card className="divide-y divide-line">{items.map(([q, a]) => <details key={q} open={Boolean(n)} className="group"><summary className="flex items-center justify-between gap-4 p-5 cursor-pointer font-semibold list-none">{q}<ChevronDown className="w-5 h-5 text-muted shrink-0 transition-transform group-open:rotate-180" /></summary><p className="px-5 pb-5 text-muted leading-relaxed">{a}</p></details>)}</Card></section>
      ))}
      <Card className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"><div><p className="font-display font-bold text-lg">Still stuck?</p><p className="text-muted">Start a conversation, or <Link to="/contact" className="link">send an email</Link>.</p></div><div className="flex gap-2"><Button to="/contact" variant="outline"><Mail className="w-4 h-4" />Email</Button><Button to="/dashboard/support"><MessageCircle className="w-4 h-4" />Support</Button></div></Card>
    </div>
  );
}
