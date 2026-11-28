import { useState } from "react";
import { CircleCheck, Clock, LifeBuoy, MapPin } from "lucide-react";
import { api, useAction } from "../lib/api";
import { useAuth } from "../context/auth";
import { Button, Card, Input, PageHeader, Textarea, ErrorBox } from "../components/ui";

export default function Contact() {
  const { user } = useAuth();
  const [f, setF] = useState({ name: user?.name || "", email: user?.email || "", message: "" });
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const send = useAction(() => api("/contact", { method: "POST", body: f }), { quiet: true });
  return (
    <div className="wrap py-12">
      <PageHeader title="Talk to us" text="Questions about a listing, your account or the project itself are all welcome." />
      <div className="grid lg:grid-cols-[1fr_1.5fr] gap-6 items-start">
        <div className="space-y-4">{[[MapPin, "Where we are", "Karachi, Pakistan"], [Clock, "Reply time", "Within one business day"], [LifeBuoy, "Have an account?", "Support conversations in your dashboard are the fastest way to reach us."]].map(([Icon, t, x]) => <Card key={t} className="p-5 flex gap-4"><span className="w-11 h-11 rounded-2xl bg-brand/10 text-brand grid place-items-center shrink-0"><Icon className="w-5 h-5" /></span><div><p className="font-semibold">{t}</p><p className="text-muted">{x}</p></div></Card>)}</div>
        <Card className="p-6 sm:p-8">
          {send.isSuccess ? <div className="text-center py-10"><CircleCheck className="w-12 h-12 text-good mx-auto" /><h2 className="text-2xl font-bold mt-4">Message sent</h2><p className="text-muted mt-2">We will reply to {f.email}.</p><Button variant="outline" className="mt-6" onClick={() => { setF({ ...f, message: "" }); send.reset(); }}>Send another</Button></div> : (
            <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); send.mutate(); }}>
              <div className="grid sm:grid-cols-2 gap-5"><Input label="Your name" required minLength={2} autoComplete="name" value={f.name} onChange={up("name")} /><Input label="Email" type="email" required autoComplete="email" value={f.email} onChange={up("email")} /></div>
              <Textarea label="Message" required minLength={10} rows={6} value={f.message} onChange={up("message")} />
              {send.isError && <ErrorBox error={send.error} />}
              <Button type="submit" size="lg" loading={send.isPending}>Send message</Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
