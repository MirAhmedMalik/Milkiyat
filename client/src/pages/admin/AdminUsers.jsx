import { useState } from "react";
import { useApi } from "../../lib/api";
import { usePrefs } from "../../context/prefs";
import { date } from "../../lib/format";
import { Badge, Card, Load } from "../../components/ui";
import DashHead from "../../components/DashHead";

export default function AdminUsers() {
  const q = useApi("/admin/users");
  const { money } = usePrefs();
  const [term, setTerm] = useState("");
  return (
    <>
      <DashHead title="Users"><input aria-label="Search users" className="field !w-64" placeholder="Name or email" value={term} onChange={(e) => setTerm(e.target.value)} /></DashHead>
      <Load q={q}>{(d) => <Card className="overflow-x-auto"><table className="w-full min-w-[700px] text-left"><thead><tr className="text-sm text-muted">{["Name", "Verified", "Invested", "Wallet", "Joined"].map((h) => <th key={h} scope="col" className="p-4 font-medium">{h}</th>)}</tr></thead><tbody>{d.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(term.toLowerCase())).map((u) => <tr key={u.id} className="border-t border-line"><td className="p-4"><p className="font-semibold">{u.name} {u.role === "admin" && <Badge tone="gold">Admin</Badge>}</p><p className="text-sm text-muted">{u.email}</p></td><td className="p-4"><Badge tone={u.kycStatus === "verified" ? "good" : "neutral"} className="capitalize">{u.kycStatus}</Badge></td><td className="p-4 font-semibold">{money(u.invested)}</td><td className="p-4">{money(u.wallet)}</td><td className="p-4 text-muted">{date(u.createdAt)}</td></tr>)}</tbody></table></Card>}</Load>
    </>
  );
}
