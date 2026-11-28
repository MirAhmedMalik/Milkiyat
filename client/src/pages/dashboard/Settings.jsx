import { useState } from "react";
import { LogOut } from "lucide-react";
import { api, useAction } from "../../lib/api";
import { useAuth } from "../../context/auth";
import { PKR_RATE, usePrefs } from "../../context/prefs";
import { Button, Card, ErrorBox, Tabs } from "../../components/ui";
import { Password } from "../Login";
import DashHead from "../../components/DashHead";

export default function Settings() {
  const { logout } = useAuth();
  const { theme, setTheme, currency, setCurrency } = usePrefs();
  const [f, setF] = useState({ current: "", next: "" });
  const change = useAction(() => api("/auth/password", { method: "POST", body: f }), { quiet: true, success: "Password changed", onSuccess: () => setF({ current: "", next: "" }) });
  return (
    <>
      <DashHead title="Settings" />
      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <Card className="p-6 sm:p-8 space-y-6"><h2 className="font-bold text-lg">Display</h2><div><p className="text-sm font-semibold mb-2">Theme</p><Tabs value={theme} onChange={setTheme} options={[["light", "Light"], ["dark", "Dark"]]} /></div><div><p className="text-sm font-semibold mb-2">Currency</p><Tabs value={currency} onChange={setCurrency} options={[["USD", "US dollars"], ["PKR", "Rupees"]]} /><p className="text-sm text-muted mt-2">Rupee prices use a fixed example rate of {PKR_RATE} to the dollar. Amounts you type are always in dollars.</p></div></Card>
        <Card className="p-6 sm:p-8"><h2 className="font-bold text-lg mb-5">Security</h2><form className="space-y-5" onSubmit={(e) => { e.preventDefault(); change.mutate(); }}><Password label="Current password" required autoComplete="current-password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} /><Password label="New password" required minLength={8} autoComplete="new-password" hint="At least 8 characters" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} />{change.isError && <ErrorBox error={change.error} />}<Button type="submit" loading={change.isPending}>Change password</Button></form></Card>
        <Card className="p-6 sm:p-8 flex items-center justify-between gap-4"><div><h2 className="font-bold text-lg">Log out</h2><p className="text-muted">On this device only.</p></div><Button variant="danger" onClick={logout}><LogOut className="w-4 h-4" />Log out</Button></Card>
      </div>
    </>
  );
}
