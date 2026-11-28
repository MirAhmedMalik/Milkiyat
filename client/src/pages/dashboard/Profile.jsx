import { useState } from "react";
import { Link } from "react-router-dom";
import { BadgeCheck, ShieldAlert } from "lucide-react";
import { api, useAction } from "../../lib/api";
import { useAuth } from "../../context/auth";
import { date } from "../../lib/format";
import { Badge, Button, Card, Input, Textarea } from "../../components/ui";
import { Avatar } from "../../components/controls";
import DashHead from "../../components/DashHead";

export default function Profile() {
  const { user } = useAuth();
  const [f, setF] = useState({ name: user.name, phone: user.phone || "", bio: user.bio || "" });
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = useAction(() => api("/auth/me", { method: "PATCH", body: f }), { success: "Profile saved" });
  const ok = user.kycStatus === "verified";
  return (
    <>
      <DashHead title="Profile" text="Your details." />
      <div className="grid lg:grid-cols-[300px_1fr] gap-6 items-start">
        <Card className="p-7 text-center"><Avatar name={user.name} className="w-20 h-20 text-3xl mx-auto !rounded-[24px]" /><p className="font-display font-bold text-xl mt-4">{user.name}</p><p className="text-muted break-all">{user.email}</p><div className="mt-4"><Badge tone={ok ? "good" : "warn"}>{ok ? <BadgeCheck className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}{ok ? "Verified" : user.kycStatus === "review" ? "Being checked" : "Not verified"}</Badge></div>{!ok && user.kycStatus !== "review" && <Link to="/kyc" className="link text-sm block mt-3">Verify now</Link>}<dl className="text-left mt-6 pt-5 border-t border-line space-y-3 text-sm"><div className="flex justify-between"><dt className="text-muted">Member since</dt><dd className="font-semibold">{date(user.createdAt)}</dd></div><div className="flex justify-between"><dt className="text-muted">Style</dt><dd className="font-semibold capitalize">{user.riskProfile || <Link to="/match" className="link">Find out</Link>}</dd></div></dl></Card>
        <Card className="p-6 sm:p-8"><form className="space-y-5" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}><Input label="Full name" required minLength={2} autoComplete="name" value={f.name} onChange={up("name")} /><Input label="Email" value={user.email} disabled hint="Email cannot be changed here" /><Input label="Phone" type="tel" autoComplete="tel" maxLength={20} value={f.phone} onChange={up("phone")} placeholder="03xx xxxxxxx" /><Textarea label="About you" maxLength={300} value={f.bio} onChange={up("bio")} /><Button type="submit" loading={save.isPending}>Save changes</Button></form></Card>
      </div>
    </>
  );
}
