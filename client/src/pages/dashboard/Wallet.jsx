import { useState } from "react";
import clsx from "clsx";
import { ArrowDownLeft, ArrowUpRight, Download, Info, Receipt } from "lucide-react";
import { api, useApi, useAction } from "../../lib/api";
import { usePrefs } from "../../context/prefs";
import { date, downloadCsv } from "../../lib/format";
import { Badge, Button, Card, Empty, ErrorBox, Input, Load, Modal, Select, Stat } from "../../components/ui";
import { TYPE_ICON, TYPE_LABEL } from "../../components/icons";
import DashHead from "../../components/DashHead";

const METHODS = ["bank transfer", "JazzCash", "Easypaisa", "Raast"];

function MoneyModal({ kind, onClose, balance }) {
  const { money } = usePrefs();
  const [amount, setAmount] = useState("100");
  const [method, setMethod] = useState(METHODS[0]);
  const n = Number(amount) || 0;
  const inn = kind === "deposit";
  const run = useAction(() => api(`/wallet/${kind}`, { method: "POST", body: { amount: n, method } }), { quiet: true, success: inn ? `${money(n)} added` : `${money(n)} withdrawn`, onSuccess: onClose });
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); run.mutate(); }}>
      <p className="flex gap-2 text-sm rounded-2xl bg-soft p-4"><Info className="w-5 h-5 shrink-0 text-brand" />Simulated money. Nothing is charged and no bank details are needed.</p>
      <Input label="Amount in US dollars" type="number" min="1" max={inn ? 25000 : Math.min(25000, balance)} step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} inputClass="!h-14 !text-2xl font-display font-bold" hint={inn ? undefined : `Available: ${money(balance)}`} />
      <div className="flex gap-2">{[50, 100, 500, 1000].filter((x) => inn || x <= balance).map((x) => <button key={x} type="button" onClick={() => setAmount(String(x))} className="flex-1 h-9 rounded-btn border border-line text-sm font-semibold hover:border-brand">${x}</button>)}</div>
      <Select label={inn ? "From" : "To"} value={method} onChange={(e) => setMethod(e.target.value)} options={METHODS.map((m) => [m, m[0].toUpperCase() + m.slice(1)])} />
      {run.isError && <ErrorBox error={run.error} />}
      <Button type="submit" size="lg" className="w-full" loading={run.isPending} disabled={n < 1}>{inn ? "Add" : "Withdraw"} {money(n)}</Button>
    </form>
  );
}

export default function Wallet() {
  const q = useApi("/wallet");
  const { money } = usePrefs();
  const [modal, setModal] = useState(null);
  const [type, setType] = useState("");
  const [shown, setShown] = useState(20);
  return (
    <>
      <DashHead title="Wallet" text="Demo money you can invest, withdraw or let grow."><Button variant="outline" onClick={() => setModal("withdraw")} disabled={!q.data?.balance}><ArrowUpRight className="w-4 h-4" />Withdraw</Button><Button onClick={() => setModal("deposit")}><ArrowDownLeft className="w-4 h-4" />Add funds</Button></DashHead>
      <Load q={q}>{(d) => {
        const list = d.transactions.filter((t) => !type || t.type === type);
        return (
          <>
            <div className="grid lg:grid-cols-[1.3fr_1fr_1fr_1fr] sm:grid-cols-2 gap-4 mb-6">
              <div className="relative overflow-hidden rounded-card bg-deep text-white p-6"><div className="khatam absolute inset-0 opacity-[.06]" /><p className="relative text-white/60">Available balance</p><p className="relative font-display font-extrabold text-[38px] leading-none mt-3">{money(d.balance, { cents: 2 })}</p></div>
              <Stat label="Added" value={money((d.totals.deposit || 0) + (d.totals.bonus || 0))} /><Stat label="Rent received" value={money(d.totals.payout || 0, { cents: 2 })} tone="good" /><Stat label="Withdrawn" value={money(-(d.totals.withdraw || 0))} />
            </div>
            <Card>
              <div className="flex flex-wrap items-center gap-3 justify-between p-5 border-b border-line"><h2 className="font-bold text-lg">Transactions</h2><div className="flex gap-2"><select aria-label="Filter by type" className="field !h-10 !w-44" value={type} onChange={(e) => { setType(e.target.value); setShown(20); }}><option value="">All types</option>{Object.entries(TYPE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><Button variant="outline" size="sm" className="!h-10" disabled={!list.length} onClick={() => downloadCsv("milkiyat-transactions.csv", [["Date", "Type", "Description", "Amount USD", "Balance USD"], ...list.map((t) => [date(t.createdAt), t.type, t.description, t.amount, t.balance])])}><Download className="w-4 h-4" />CSV</Button></div></div>
              {list.length === 0 ? <div className="p-5"><Empty icon={Receipt} title="No transactions" text="Money in and out will show here." /></div> : <ul className="divide-y divide-line">{list.slice(0, shown).map((t) => { const Icon = TYPE_ICON[t.type] || Receipt; return <li key={t.id} className="flex items-center gap-4 p-4 sm:px-5"><span className={clsx("w-10 h-10 rounded-xl grid place-items-center shrink-0", t.amount > 0 ? "bg-good/10 text-good" : "bg-soft text-muted")}><Icon className="w-5 h-5" /></span><div className="min-w-0 flex-1"><p className="font-medium truncate">{t.description}</p><p className="text-sm text-muted">{date(t.createdAt)}</p></div><div className="text-right"><p className={clsx("font-semibold", t.amount > 0 && "text-good")}>{t.amount > 0 ? "+" : ""}{money(t.amount, { cents: 2 })}</p><p className="text-xs text-muted">{money(t.balance, { cents: 2 })}</p></div></li>; })}</ul>}
              {shown < list.length && <div className="p-4 border-t border-line text-center"><Button variant="ghost" onClick={() => setShown(shown + 30)}>Show more</Button></div>}
            </Card>
            <Modal open={Boolean(modal)} onClose={() => setModal(null)} title={modal === "deposit" ? "Add demo funds" : "Withdraw demo funds"}>{modal && <MoneyModal kind={modal} balance={d.balance} onClose={() => setModal(null)} />}</Modal>
          </>
        );
      }}</Load>
      <p className="mt-5"><Badge>Demo wallet</Badge></p>
    </>
  );
}
