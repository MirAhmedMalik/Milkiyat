export const date = (d, opts = { day: "numeric", month: "short", year: "numeric" }) => new Date(d).toLocaleDateString("en-GB", opts);
export const monthName = (m, opts = { month: "short", year: "2-digit" }) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });
export const pct = (n, d = 1) => `${Number(n).toFixed(d)}%`;

// Small stakes must not round away to 0%.
export function share(n) {
  if (!n) return "0%";
  if (n < 0.0001) return "<0.0001%";
  return `${n < 1 ? Number(n.toPrecision(2)) : Number(n.toFixed(1))}%`;
}

export function ago(d) {
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return date(d);
}

export function downloadCsv(name, rows) {
  const cell = (v) => {
    let s = String(v ?? "");
    if (/^[=+\-@]/.test(s) && Number.isNaN(Number(s))) s = `'${s}`; // keep spreadsheets from running it
    return `"${s.replace(/"/g, '""')}"`;
  };
  const url = URL.createObjectURL(new Blob(["﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Photos come from Unsplash, which can serve the size we need.
export const photo = (url, w) => (url?.includes("images.unsplash.com") ? url.replace(/w=\d+/, `w=${w}`) : url);
