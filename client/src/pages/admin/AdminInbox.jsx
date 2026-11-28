import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import clsx from "clsx";
import { Inbox, CircleHelp } from "lucide-react";
import { api, useApi, useAction } from "../../lib/api";
import { ago } from "../../lib/format";
import { Badge, Button, Card, Empty, Load, Tabs } from "../../components/ui";
import Thread from "../../components/Thread";
import DashHead from "../../components/DashHead";

function Question({ q }) {
  const [text, setText] = useState("");
  const send = useAction(() => api(`/admin/questions/${q.id}`, { method: "POST", body: { answer: text } }), { success: "Answer posted" });
  return <Card className="p-5"><Link to={`/property/${q.property.id}`} className="link text-sm">{q.property.title}</Link><p className="font-semibold mt-1">{q.body}</p><p className="text-sm text-muted">{q.user.name}, {ago(q.createdAt)}</p>{q.answer ? <p className="mt-3 pl-4 border-l-2 border-gold">{q.answer}</p> : <form className="flex gap-2 mt-4" onSubmit={(e) => { e.preventDefault(); send.mutate(); }}><input aria-label="Answer" className="field" maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write an answer" /><Button type="submit" loading={send.isPending} disabled={text.trim().length < 2}>Post</Button></form>}</Card>;
}

export default function AdminInbox() {
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") === "questions" ? "questions" : "messages";
  const t = useApi("/admin/tickets", { refetchInterval: 15000 });
  const qs = useApi("/admin/questions");
  const [at, setAt] = useState(null);
  const reply = useAction(({ id, body }) => api(`/admin/tickets/${id}/reply`, { method: "POST", body: { body } }), { success: "Reply sent" });
  return (
    <>
      <DashHead title="Inbox" text="Support messages and questions about listings." />
      <Tabs value={tab} onChange={(v) => setParams(v === "questions" ? { tab: v } : {}, { replace: true })} options={[["messages", "Messages", (t.data || []).filter((x) => x.status === "open").length], ["questions", "Questions", (qs.data || []).filter((x) => !x.answer).length]]} className="mb-5" />
      {tab === "messages" ? <Load q={t}>{(list) => {
        if (!list.length) return <Empty icon={Inbox} title="No messages" />;
        const x = list.find((k) => k.id === at) || list[0];
        return <Card className="grid md:grid-cols-[280px_1fr] overflow-hidden"><div className="border-b md:border-b-0 md:border-r border-line max-h-56 md:max-h-[532px] overflow-y-auto">{list.map((k) => <button key={k.id} type="button" onClick={() => setAt(k.id)} className={clsx("w-full text-left p-4 border-b border-line", k.id === x.id ? "bg-soft" : "hover:bg-soft/60")}><p className="font-semibold truncate">{k.subject}</p><p className="text-sm text-muted truncate">{k.user.name}</p><div className="flex justify-between mt-2"><Badge tone={k.status === "open" ? "gold" : "neutral"} className="capitalize">{k.status}</Badge><span className="text-xs text-muted">{ago(k.updatedAt)}</span></div></button>)}</div><div className="min-w-0"><div className="px-5 h-[72px] flex flex-col justify-center border-b border-line"><p className="font-bold truncate">{x.subject}</p><p className="text-sm text-muted truncate">{x.user.email}</p></div><Thread key={x.id} messages={x.messages} mine="staff" sending={reply.isPending} onSend={(body, clear) => reply.mutate({ id: x.id, body }, { onSuccess: clear })} /></div></Card>;
      }}</Load> : <Load q={qs}>{(list) => list.length === 0 ? <Empty icon={CircleHelp} title="No questions" /> : <div className="space-y-4">{list.map((q) => <Question key={q.id} q={q} />)}</div>}</Load>}
    </>
  );
}
