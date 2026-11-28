import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { BadgeCheck, CircleX } from "lucide-react";
import { useApi } from "../lib/api";
import { usePrefs } from "../context/prefs";
import { date, share } from "../lib/format";
import { Button, Card, Input, PageHeader } from "../components/ui";

export default function Verify() {
  const { code } = useParams();
  const [value, setValue] = useState(code || "");
  const { money } = usePrefs();
  const navigate = useNavigate();
  const q = useApi(code ? `/certificates/verify/${encodeURIComponent(code)}` : null, { retry: false });
  return (
    <div className="max-w-[720px] mx-auto px-4 sm:px-6 py-12">
      <PageHeader title="Check a certificate" text="Enter the code on a Milkiyat certificate, or scan it, to see whether it is genuine and current." />
      <form className="flex flex-col sm:flex-row gap-3 sm:items-end" onSubmit={(e) => { e.preventDefault(); if (value.trim()) navigate(`/verify/${encodeURIComponent(value.trim().toUpperCase())}`); }}><Input label="Certificate code" className="flex-1" value={value} onChange={(e) => setValue(e.target.value)} placeholder="MLK-1-1-0A1B2C3D4E" /><Button type="submit">Check</Button></form>
      {q.isFetching && <div className="skeleton h-48 !rounded-card mt-8" />}
      {q.isError && !q.isFetching && <Card className="p-7 mt-8 flex gap-4"><CircleX className="w-8 h-8 text-bad shrink-0" /><div><h2 className="font-bold text-xl">Not valid</h2><p className="text-muted mt-1">{q.error.message}</p></div></Card>}
      {q.data && !q.isFetching && <Card className="p-7 mt-8"><div className="flex gap-4"><BadgeCheck className="w-9 h-9 text-good shrink-0" /><div><h2 className="font-bold text-xl">Genuine and current</h2><p className="text-muted mt-1 break-all">{q.data.code}</p></div></div><dl className="grid sm:grid-cols-2 gap-5 mt-7">{[["Holder", q.data.holder], ["Property", q.data.title.split(" — ")[0]], ["City", q.data.city], ["Shares", money(q.data.units)], ["Ownership", share(q.data.percentOwnership)], ["Holder since", date(q.data.since)]].map(([k, v]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="font-semibold text-lg">{v}</dd></div>)}</dl><p className="text-xs text-muted mt-6">A demonstration record. It is not a legal title.</p></Card>}
    </div>
  );
}
