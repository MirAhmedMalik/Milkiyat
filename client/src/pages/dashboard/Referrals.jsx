import { Copy, Gift, Share2, Users } from "lucide-react";
import { useApi } from "../../lib/api";
import { usePrefs } from "../../context/prefs";
import { useToast } from "../../context/toast";
import { date } from "../../lib/format";
import { Badge, Button, Card, Empty, Load, Stat } from "../../components/ui";
import DashHead from "../../components/DashHead";

export default function Referrals() {
  const q = useApi("/auth/referrals");
  const { money } = usePrefs();
  const toast = useToast();
  return (
    <>
      <DashHead title="Invite friends" text="You both get $5 of demo funds when they first invest." />
      <Load q={q}>{(d) => {
        const url = `${window.location.origin}/signup?ref=${d.code}`;
        const copy = () => navigator.clipboard.writeText(url).then(() => toast("Invite link copied"), () => toast("Could not copy the link", "bad"));
        return (
          <>
            <div className="relative overflow-hidden rounded-card bg-deep text-white p-8 mb-6"><div className="khatam absolute inset-0 opacity-[.06]" /><div className="relative flex flex-col md:flex-row md:items-center gap-6 justify-between"><div><p className="text-white/60">Your invite code</p><p className="font-display font-extrabold text-[40px] tracking-wide leading-none mt-2">{d.code}</p></div><div className="flex gap-2"><Button variant="gold" onClick={copy}><Copy className="w-4 h-4" />Copy link</Button>{navigator.share && <Button variant="glass" onClick={() => navigator.share({ title: "Join me on Milkiyat", url }).catch(() => {})}><Share2 className="w-4 h-4" />Share</Button>}</div></div></div>
            <div className="grid grid-cols-2 gap-4 mb-6"><Stat label="Friends joined" value={d.friends.length} icon={Users} /><Stat label="Bonuses earned" value={money(d.earned)} icon={Gift} tone="good" /></div>
            {d.friends.length === 0 ? <Empty icon={Users} title="No invites used yet" text="Share your link to get started." /> : <Card className="divide-y divide-line">{d.friends.map((f, i) => <div key={i} className="p-5 flex items-center justify-between"><div><p className="font-semibold">{f.name}</p><p className="text-sm text-muted">Joined {date(f.joined)}</p></div><Badge tone={f.invested ? "good" : "neutral"}>{f.invested ? "Invested" : "Not invested yet"}</Badge></div>)}</Card>}
          </>
        );
      }}</Load>
    </>
  );
}
