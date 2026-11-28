import { useState } from "react";
import { useNavigate } from "react-router-dom";
import clsx from "clsx";
import { Bell, CheckCheck, Trash2 } from "lucide-react";
import { api, useApi, useAction } from "../../lib/api";
import { ago } from "../../lib/format";
import { Button, Card, Empty, IconButton, Load, Tabs } from "../../components/ui";
import { TYPE_ICON } from "../../components/icons";
import DashHead from "../../components/DashHead";

export default function Notifications() {
  const q = useApi("/notifications");
  const navigate = useNavigate();
  const [tab, setTab] = useState("all");
  const read = useAction((id) => api(`/notifications/${id}/read`, { method: "POST" }));
  const all = useAction(() => api("/notifications/read-all", { method: "POST" }), { success: "All marked as read" });
  const del = useAction((id) => api(`/notifications/${id}`, { method: "DELETE" }));
  const unread = (q.data || []).filter((n) => !n.read).length;
  const open = (n) => { if (!n.read) read.mutate(n.id); if (n.link?.startsWith("/")) navigate(n.link); };
  return (
    <>
      <DashHead title="Notifications"><Button variant="outline" disabled={!unread} onClick={() => all.mutate()}><CheckCheck className="w-4 h-4" />Mark all read</Button></DashHead>
      <Tabs value={tab} onChange={setTab} options={[["all", "All"], ["unread", "Unread", unread]]} className="mb-5" />
      <Load q={q}>{(d) => { const list = d.filter((n) => tab === "all" || !n.read); return list.length === 0 ? <Empty icon={Bell} title={tab === "unread" ? "All caught up" : "Nothing yet"} /> : <Card className="divide-y divide-line">{list.map((n) => { const Icon = TYPE_ICON[n.type] || Bell; return <div key={n.id} className={clsx("flex items-center gap-2 pr-3", !n.read && "bg-brand/5")}><button type="button" onClick={() => open(n)} className="flex-1 flex items-start gap-4 p-5 text-left min-w-0"><span className={clsx("w-10 h-10 rounded-xl grid place-items-center shrink-0", n.read ? "bg-soft text-muted" : "bg-brand/15 text-brand")}><Icon className="w-5 h-5" /></span><span className="min-w-0"><span className="font-semibold flex items-center gap-2">{n.title}{!n.read && <span className="w-2 h-2 rounded-full bg-gold" aria-label="Unread" />}</span><span className="block text-muted">{n.body}</span><span className="block text-xs text-muted mt-1">{ago(n.createdAt)}</span></span></button><IconButton label="Delete notification" onClick={() => del.mutate(n.id)}><Trash2 className="w-4 h-4" /></IconButton></div>; })}</Card>; }}</Load>
    </>
  );
}
