import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Send } from "lucide-react";
import { ago } from "../lib/format";
import { Button } from "./ui";

// A conversation. `mine` says which side the viewer is on.
export default function Thread({ messages, mine, onSend, sending, closed }) {
  const [text, setText] = useState("");
  const end = useRef(null);
  useEffect(() => { if (end.current) end.current.scrollTop = end.current.scrollHeight; }, [messages.length]);
  const submit = (e) => { e.preventDefault(); if (text.trim().length > 1) onSend(text.trim(), () => setText("")); };
  return (
    <div className="flex flex-col h-[460px]">
      <div ref={end} className="flex-1 overflow-y-auto p-5 space-y-3">{messages.map((m) => { const me = m.fromStaff === (mine === "staff"); return <div key={m.id} className={clsx("flex", me && "justify-end")}><div className={clsx("max-w-[80%] rounded-2xl px-4 py-2.5", me ? "bg-brand text-brand-ink rounded-br-md" : "bg-soft rounded-bl-md")}><p className="whitespace-pre-wrap break-words">{m.body}</p><p className={clsx("text-xs mt-1", me ? "opacity-75" : "text-muted")}>{ago(m.createdAt)}</p></div></div>; })}</div>
      <form onSubmit={submit} className="p-4 border-t border-line flex gap-2"><input aria-label="Your message" className="field" maxLength={2000} placeholder={closed ? "Write to reopen this conversation" : "Write a message"} value={text} onChange={(e) => setText(e.target.value)} /><Button type="submit" aria-label="Send" loading={sending} disabled={text.trim().length < 2}><Send className="w-4 h-4" /></Button></form>
    </div>
  );
}
