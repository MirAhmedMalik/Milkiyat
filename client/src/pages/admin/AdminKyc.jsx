import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { api, useApi, useAction } from "../../lib/api";
import { ago, date } from "../../lib/format";
import { Badge, Button, Card, Empty, Input, Load, Modal, Tabs } from "../../components/ui";
import DashHead from "../../components/DashHead";

const TONE = { verified: "good", review: "gold", rejected: "bad" };

export default function AdminKyc() {
  const q = useApi("/admin/kyc");
  const [tab, setTab] = useState("review");
  const [rej, setRej] = useState(null);
  const [note, setNote] = useState("");
  const decide = useAction(({ id, ...body }) => api(`/admin/kyc/${id}`, { method: "POST", body }), { success: (d, v) => (v.status === "verified" ? "Approved" : "Sent back"), onSuccess: () => { setRej(null); setNote(""); } });
  return (
    <>
      <DashHead title="Identity checks" text="Details that could not be confirmed automatically." />
      <Tabs value={tab} onChange={setTab} options={[["review", "Waiting", (q.data || []).filter((k) => k.status === "review").length], ["all", "All"]]} className="mb-5" />
      <Load q={q}>{(d) => { const list = d.filter((k) => tab === "all" || k.status === "review"); return list.length === 0 ? <Empty icon={ShieldCheck} title="Nothing waiting" /> : <div className="space-y-4">{list.map((k) => <Card key={k.id} className="p-6"><div className="flex flex-wrap justify-between gap-4"><div><p className="font-bold text-lg">{k.fullName}</p><p className="text-muted">Account: {k.user.name}, {k.user.email}</p></div><Badge tone={TONE[k.status]} className="self-start capitalize">{k.status}</Badge></div><dl className="flex flex-wrap gap-x-10 gap-y-3 mt-5">{[["CNIC ending", k.idLast4], ["Date of birth", date(k.dob, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })], ["Entered", k.source === "manual" ? "By hand" : "From a document"], ["Sent", ago(k.createdAt)]].map(([a, b]) => <div key={a}><dt className="text-sm text-muted">{a}</dt><dd className="font-semibold">{b}</dd></div>)}</dl>{k.note && <p className="text-sm text-muted mt-4">Note: {k.note}</p>}{k.status === "review" && <div className="flex gap-2 mt-5"><Button size="sm" onClick={() => decide.mutate({ id: k.id, status: "verified" })}>Approve</Button><Button size="sm" variant="danger" onClick={() => setRej(k)}>Send back</Button></div>}</Card>)}</div>; }}</Load>
      <Modal open={Boolean(rej)} onClose={() => setRej(null)} title="Send back"><form className="space-y-5" onSubmit={(e) => { e.preventDefault(); decide.mutate({ id: rej.id, status: "rejected", note }); }}><Input label="What should they fix?" required maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} /><Button type="submit" variant="danger" className="w-full" loading={decide.isPending}>Send back</Button></form></Modal>
    </>
  );
}
