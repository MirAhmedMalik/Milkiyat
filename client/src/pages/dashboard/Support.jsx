import { useState } from "react";
import clsx from "clsx";
import { MessageCircle, Plus } from "lucide-react";
import { api, useApi, useAction } from "../../lib/api";
import { ago } from "../../lib/format";
import { Badge, Button, Card, Empty, ErrorBox, Input, Load, Modal, Select, Textarea } from "../../components/ui";
import Thread from "../../components/Thread";
import DashHead from "../../components/DashHead";

const TONE = { open: "gold", answered: "good", closed: "neutral" };
const LABEL = { open: "Waiting for us", answered: "Answered", closed: "Closed" };

export default function Support() {
  const q = useApi("/tickets", { refetchInterval: 15000 });
  const [at, setAt] = useState(null);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ subject: "", category: "General", body: "" });
  const create = useAction(() => api("/tickets", { method: "POST", body: f }), { quiet: true, success: "Message sent", onSuccess: (t) => { setAt(t.id); setOpen(false); setF({ subject: "", category: "General", body: "" }); } });
  const reply = useAction(({ id, body }) => api(`/tickets/${id}/reply`, { method: "POST", body: { body } }));
  const close = useAction((id) => api(`/tickets/${id}/close`, { method: "POST" }), { success: "Conversation closed" });
  return (
    <>
      <DashHead title="Support" text="Talk to the Milkiyat team."><Button to="/help" variant="outline">Help centre</Button><Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" />New message</Button></DashHead>
      <Load q={q}>{(list) => {
        if (!list.length) return <Empty icon={MessageCircle} title="No conversations" text="Ask us anything about your account or a listing." action={<Button onClick={() => setOpen(true)}>Start one</Button>} />;
        const t = list.find((x) => x.id === at) || list[0];
        return (
          <Card className="grid md:grid-cols-[280px_1fr] overflow-hidden">
            <div className="border-b md:border-b-0 md:border-r border-line max-h-56 md:max-h-[532px] overflow-y-auto">{list.map((x) => <button key={x.id} type="button" onClick={() => setAt(x.id)} className={clsx("w-full text-left p-4 border-b border-line", x.id === t.id ? "bg-soft" : "hover:bg-soft/60")}><p className="font-semibold truncate">{x.subject}</p><div className="flex justify-between items-center mt-2"><Badge tone={TONE[x.status]}>{LABEL[x.status]}</Badge><span className="text-xs text-muted">{ago(x.updatedAt)}</span></div></button>)}</div>
            <div className="min-w-0"><div className="flex items-center justify-between gap-3 px-5 h-[72px] border-b border-line"><div className="min-w-0"><p className="font-bold truncate">{t.subject}</p><p className="text-sm text-muted">{t.category}</p></div>{t.status !== "closed" && <Button size="sm" variant="outline" onClick={() => close.mutate(t.id)}>Close</Button>}</div><Thread key={t.id} messages={t.messages} mine="user" closed={t.status === "closed"} sending={reply.isPending} onSend={(body, clear) => reply.mutate({ id: t.id, body }, { onSuccess: clear })} /></div>
          </Card>
        );
      }}</Load>
      <Modal open={open} onClose={() => setOpen(false)} title="New message"><form className="space-y-5" onSubmit={(e) => { e.preventDefault(); create.mutate(); }}><Input label="Subject" required minLength={3} maxLength={100} value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /><Select label="About" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} options={["General", "Investing", "Payouts", "Verification", "Resale", "Technical"]} /><Textarea label="Message" required minLength={2} maxLength={2000} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} />{create.isError && <ErrorBox error={create.error} />}<Button type="submit" size="lg" className="w-full" loading={create.isPending}>Send</Button></form></Modal>
    </>
  );
}
