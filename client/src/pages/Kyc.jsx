import { useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import clsx from "clsx";
import { BadgeCheck, Clock, LoaderCircle, ScanLine, Upload, TriangleAlert, Check } from "lucide-react";
import { api, useApi, useAction } from "../lib/api";
import { useAuth } from "../context/auth";
import { date } from "../lib/format";
import { Badge, Button, Card, ErrorBox, Input, Load, PageHeader } from "../components/ui";

const STEPS = ["Document", "Check details", "Done"];

function Form({ status, note, autoRead }) {
  const [step, setStep] = useState(0);
  const [f, setF] = useState({ name: "", id_number: "", dob: "" });
  const [review, setReview] = useState({});
  const [drag, setDrag] = useState(false);
  const file = useRef(null);
  const up = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const read = useAction((doc) => { const fd = new FormData(); fd.append("document", doc); return api("/kyc/extract", { method: "POST", body: fd }); }, { quiet: true, onSuccess: (d) => { setF(d.fields); setReview(d.review); setStep(1); } });
  const confirm = useAction(() => api("/kyc/confirm", { method: "POST", body: { fields: f } }), { quiet: true });
  const cnic = (e) => {
    const d = e.target.value.replace(/\D/g, "").slice(0, 13);
    setF({ ...f, id_number: [d.slice(0, 5), d.slice(5, 12), d.slice(12)].filter(Boolean).join("-") });
  };
  const flag = (k) => (review[k] ? "We could not read this clearly. Please check it." : undefined);

  return (
    <>
      <ol className="flex items-center gap-3 mb-8">{STEPS.map((s, i) => <li key={s} className={clsx("flex items-center gap-2 text-sm font-semibold", i <= step ? "text-ink" : "text-muted", i < 2 && "flex-1")}><span className={clsx("w-8 h-8 rounded-[10px] grid place-items-center", i < step ? "bg-brand text-brand-ink" : i === step ? "bg-deep text-gold" : "bg-soft")}>{i < step ? <Check className="w-4 h-4" /> : i + 1}</span><span className="hidden sm:inline">{s}</span>{i < 2 && <span className="flex-1 h-px bg-line" />}</li>)}</ol>
      {status === "rejected" && <div className="rounded-2xl bg-warn/10 text-warn p-4 mb-6 flex gap-3"><TriangleAlert className="w-5 h-5 shrink-0" /><p className="font-medium">Your last attempt needs another look. {note}</p></div>}
      {step === 0 ? (
        <Card className="p-6 sm:p-8">
          <h2 className="text-xl font-bold">Upload your CNIC</h2><p className="text-muted mt-1 mb-6">We read your name, number and date of birth so you do not have to type them. The photo is sent to Nutrient for reading and is not saved on our server.</p>
          <div role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && file.current.click()} onClick={() => !read.isPending && file.current.click()} onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); const x = e.dataTransfer.files?.[0]; if (x && !read.isPending) read.mutate(x); }} className={clsx("rounded-card border-2 border-dashed p-10 text-center cursor-pointer transition-colors", drag ? "border-gold bg-gold/10" : "border-line hover:border-brand")}>
            <input ref={file} type="file" className="hidden" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => { const x = e.target.files?.[0]; e.target.value = ""; if (x) read.mutate(x); }} />
            {read.isPending ? <><LoaderCircle className="w-9 h-9 mx-auto text-brand animate-spin" /><p className="font-semibold mt-4">Reading your document</p></> : <><Upload className="w-9 h-9 mx-auto text-brand" /><p className="font-semibold mt-4">Choose a photo or drop it here</p><p className="text-sm text-muted mt-1">JPG, PNG, WebP or PDF, up to 8 MB</p></>}
          </div>
          {!autoRead && <p className="text-sm text-muted mt-4">Automatic reading is not set up on this server, so enter your details by hand.</p>}
          {read.isError && <div className="mt-5"><ErrorBox error={read.error} /></div>}
          <Button variant="ghost" className="mt-5" onClick={() => { setReview({}); setStep(1); }}>Enter details by hand</Button>
        </Card>
      ) : (
        <Card className="p-6 sm:p-8">
          <h2 className="text-xl font-bold">Check your details</h2><p className="text-muted mt-1 mb-6">They must match your CNIC.</p>
          <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); confirm.mutate(); }}>
            <Input label="Full name" required minLength={3} value={f.name} onChange={up("name")} error={flag("name")} />
            <Input label="CNIC number" required inputMode="numeric" pattern="\d{5}-\d{7}-\d" title="Like 12345-1234567-1" placeholder="12345-1234567-1" value={f.id_number} onChange={cnic} error={flag("id_number")} />
            <Input label="Date of birth" required type="date" value={f.dob} onChange={up("dob")} error={flag("dob")} />
            {confirm.isError && <ErrorBox error={confirm.error} />}
            <div className="flex gap-2"><Button variant="outline" onClick={() => setStep(0)}>Back</Button><Button type="submit" className="flex-1" loading={confirm.isPending}>Submit details</Button></div>
          </form>
        </Card>
      )}
    </>
  );
}

export default function Kyc() {
  const { user, loading } = useAuth();
  const q = useApi(user ? "/kyc/status" : null);
  if (!user && !loading) return <Navigate to="/login" state={{ from: "/kyc" }} replace />;
  return (
    <div className="max-w-[680px] mx-auto px-4 sm:px-6 py-12">
      <PageHeader title="Verify your identity" text="Verified investors have no $500 limit." />
      <Load q={q}>{(d) => d.status === "verified" ? (
        <Card className="p-10 text-center"><BadgeCheck className="w-14 h-14 text-good mx-auto" /><h2 className="text-2xl font-bold mt-4">You are verified</h2><p className="text-muted mt-2">Your investment limit has been removed.</p><Button to="/properties" className="mt-6">Browse properties</Button></Card>
      ) : d.status === "review" ? (
        <Card className="p-10 text-center"><Clock className="w-14 h-14 text-gold-ink mx-auto" /><h2 className="text-2xl font-bold mt-4">We are checking your details</h2><p className="text-muted mt-2">Sent {date(d.submittedAt)}, CNIC ending {d.idLast4}. We will notify you.</p><Badge className="mt-4">You can invest up to $500 meanwhile</Badge></Card>
      ) : <Form {...d} />}</Load>
      <p className="flex gap-2 text-sm text-muted mt-6"><ScanLine className="w-5 h-5 shrink-0" />We keep only the last four digits of your CNIC and a one-way fingerprint of it.</p>
    </div>
  );
}
