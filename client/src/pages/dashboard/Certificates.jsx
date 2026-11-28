import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { BadgeCheck, Copy, Printer } from "lucide-react";
import { useApi } from "../../lib/api";
import { usePrefs } from "../../context/prefs";
import { useToast } from "../../context/toast";
import { date, share } from "../../lib/format";
import { Button, Card, Empty, Load } from "../../components/ui";
import { Star } from "../../components/Logo";
import DashHead from "../../components/DashHead";

export default function Certificates() {
  const q = useApi("/certificates");
  const { money } = usePrefs();
  const toast = useToast();
  const [at, setAt] = useState(0);
  return (
    <>
      <DashHead title="Certificates" text="Proof of your share in each property. Anyone can check the code."><Button variant="outline" disabled={!q.data?.length} onClick={() => window.print()}><Printer className="w-4 h-4" />Print or save as PDF</Button></DashHead>
      <Load q={q}>{(list) => {
        if (!list.length) return <Empty icon={BadgeCheck} title="No certificates yet" text="You get one for each property you own shares in." action={<Button to="/properties">Browse properties</Button>} />;
        const c = list[Math.min(at, list.length - 1)];
        const url = `${window.location.origin}/verify/${c.code}`;
        return (
          <div className="grid xl:grid-cols-[1fr_280px] gap-6 items-start">
            <div className="rounded-[26px] bg-[#fbfaf4] text-[#0c1f1a] border-[10px] border-[#063328] p-1.5 shadow-lift">
              <div className="relative border border-[#b98a1d] rounded-[10px] p-6 sm:p-10 overflow-hidden">
                <Star className="absolute -right-16 -bottom-16 w-72 h-72 text-[#063328]/[.05]" />
                <div className="relative flex items-start justify-between gap-4"><div className="flex items-center gap-3"><Star className="w-11 h-11 text-[#b98a1d]" /><div><p className="font-display font-extrabold text-2xl leading-none">Milkiyat</p><p className="font-urdu text-sm mt-1" lang="ur">ملکیت</p></div></div><p className="text-right text-sm text-[#56695f]">{c.code}</p></div>
                <h2 className="relative text-[30px] sm:text-[40px] font-extrabold leading-tight mt-9">Certificate of ownership</h2>
                <p className="relative mt-4 text-lg leading-relaxed max-w-xl">This records that <b>{c.holder}</b> holds shares with a face value of <b>{money(c.units)}</b> in</p>
                <p className="relative font-display font-bold text-2xl mt-3">{c.title}</p>
                <div className="relative flex flex-wrap items-end justify-between gap-6 mt-9">
                  <dl className="flex flex-wrap gap-x-9 gap-y-4">{[["Ownership", share(c.percentOwnership)], ["Held since", date(c.since)], ["Issued", date(new Date())]].map(([k, v]) => <div key={k}><dt className="text-sm text-[#56695f]">{k}</dt><dd className="font-semibold text-lg">{v}</dd></div>)}</dl>
                  <div className="text-center"><QRCodeSVG value={url} size={104} bgColor="#fbfaf4" fgColor="#063328" title="Scan to check this certificate" /><p className="text-xs text-[#56695f] mt-1.5">Scan to check</p></div>
                </div>
                <p className="relative text-xs text-[#56695f] mt-8">Demonstration record. Not a legal title or a security.</p>
              </div>
            </div>
            <div className="no-print space-y-3">
              <Button variant="soft" className="w-full" onClick={() => navigator.clipboard.writeText(url).then(() => toast("Link copied"), () => toast("Could not copy the link", "bad"))}><Copy className="w-4 h-4" />Copy check link</Button>
              <Card className="p-2 max-h-[420px] overflow-y-auto">{list.map((x, i) => <button key={x.code} type="button" onClick={() => setAt(i)} className={`w-full text-left p-3 rounded-2xl ${x === c ? "bg-soft" : "hover:bg-soft/60"}`}><span className="block font-semibold truncate">{x.title.split(" — ")[0]}</span><span className="text-sm text-muted">{money(x.units)}</span></button>)}</Card>
            </div>
          </div>
        );
      }}</Load>
    </>
  );
}
