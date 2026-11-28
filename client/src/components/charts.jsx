import { ResponsiveContainer, AreaChart, Area, BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell } from "recharts";

export const COLORS = ["var(--c1)", "var(--c2)", "var(--c3)", "var(--c4)", "var(--c5)"];
const axis = { stroke: "none", tick: { fill: "rgb(var(--muted))", fontSize: 12 }, tickLine: false };

function Tip({ active, payload, label, fmt, labelFmt }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl bg-surface border border-line shadow-pop px-3.5 py-2.5 text-sm">
      {label !== undefined && <p className="text-xs text-muted mb-1">{labelFmt ? labelFmt(label) : label}</p>}
      {payload.map((p) => (
        <p key={p.dataKey || p.name} className="flex items-center gap-2 font-semibold">
          <span className="w-2.5 h-2.5 rounded-sm" style={{ background: p.color || p.payload?.fill }} />
          <span className="text-muted font-medium">{p.name}</span>
          <span className="ml-auto pl-4">{fmt ? fmt(p.value) : p.value}</span>
        </p>
      ))}
    </div>
  );
}

export function Legend({ items }) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-sm">
      {items.map(([name, color]) => <span key={name} className="flex items-center gap-2 text-muted"><span className="w-3 h-3 rounded-[4px]" style={{ background: color }} />{name}</span>)}
    </div>
  );
}

export function Trend({ data, x, series, fmt, tickFmt, labelFmt, height = 260 }) {
  return (
    <div>
      {series.length > 1 && <div className="mb-3"><Legend items={series.map((s, i) => [s.name, s.color || COLORS[i]])} /></div>}
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--grid)" />
          <XAxis dataKey={x} {...axis} tickFormatter={labelFmt} minTickGap={28} />
          <YAxis {...axis} width={58} tickFormatter={tickFmt || fmt} />
          <Tooltip content={<Tip fmt={fmt} labelFmt={labelFmt} />} cursor={{ stroke: "rgb(var(--muted))", strokeDasharray: "3 3" }} />
          {series.map((s, i) => <Area key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={s.color || COLORS[i]} strokeWidth={2} fill={s.color || COLORS[i]} fillOpacity={series.length > 1 ? 0.06 : 0.12} activeDot={{ r: 5, stroke: "rgb(var(--surface))", strokeWidth: 2 }} />)}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Lines({ data, x, series, fmt, tickFmt, labelFmt, height = 260 }) {
  return (
    <div>
      <div className="mb-3"><Legend items={series.map((s, i) => [s.name, COLORS[i]])} /></div>
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--grid)" />
          <XAxis dataKey={x} {...axis} tickFormatter={labelFmt} minTickGap={28} />
          <YAxis {...axis} width={58} tickFormatter={tickFmt || fmt} />
          <Tooltip content={<Tip fmt={fmt} labelFmt={labelFmt} />} cursor={{ stroke: "rgb(var(--muted))", strokeDasharray: "3 3" }} />
          {series.map((s, i) => <Line key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={COLORS[i]} strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: "rgb(var(--surface))", strokeWidth: 2 }} />)}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Bars({ data, x, y, name, fmt, tickFmt, labelFmt, height = 240, color = "var(--c1)" }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="28%">
        <CartesianGrid vertical={false} stroke="var(--grid)" />
        <XAxis dataKey={x} {...axis} tickFormatter={labelFmt} minTickGap={6} />
        <YAxis {...axis} width={58} tickFormatter={tickFmt || fmt} />
        <Tooltip content={<Tip fmt={fmt} labelFmt={labelFmt} />} cursor={{ fill: "rgb(var(--soft))" }} />
        <Bar dataKey={y} name={name} fill={color} radius={[4, 4, 0, 0]} maxBarSize={36} />
      </BarChart>
    </ResponsiveContainer>
  );
}

// Horizontal bars with the value written beside each, readable on any screen.
export function RankBars({ data, fmt, color = "var(--c1)" }) {
  const max = Math.max(...data.map((d) => d.value), 0.0001);
  return (
    <ul className="space-y-3">
      {data.map((d) => (
        <li key={d.name} title={`${d.name}: ${fmt(d.value)}`}>
          <div className="flex justify-between text-sm mb-1.5"><span className="font-medium">{d.name}</span><span className="font-semibold">{fmt(d.value)}</span></div>
          <div className="h-2.5 rounded-[4px] bg-soft"><div className="h-full rounded-[4px]" style={{ width: `${(d.value / max) * 100}%`, background: color }} /></div>
        </li>
      ))}
    </ul>
  );
}

export function Donut({ data, fmt, center, label }) {
  const top = data.slice(0, 5);
  const rest = data.slice(5).reduce((s, d) => s + d.value, 0);
  const rows = rest > 0 ? [...data.slice(0, 5), { name: "Other", value: rest }] : top;
  const total = rows.reduce((s, d) => s + d.value, 0) || 1;
  const color = (i) => COLORS[i] || "var(--c0)";
  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      <div className="relative w-[180px] h-[180px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={rows} dataKey="value" nameKey="name" innerRadius={62} outerRadius={88} paddingAngle={rows.length > 1 ? 2 : 0} stroke="none" startAngle={90} endAngle={-270}>
              {rows.map((d, i) => <Cell key={d.name} fill={color(i)} />)}
            </Pie>
            <Tooltip content={<Tip fmt={fmt} />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 grid place-items-center text-center pointer-events-none"><div><p className="font-display font-bold text-xl leading-none">{center}</p>{label && <p className="text-xs text-muted mt-1">{label}</p>}</div></div>
      </div>
      <ul className="flex-1 w-full space-y-2.5">
        {rows.map((d, i) => (
          <li key={d.name} className="flex items-center gap-2.5 text-sm">
            <span className="w-3 h-3 rounded-[4px] shrink-0" style={{ background: color(i) }} />
            <span className="font-medium truncate">{d.name}</span>
            <span className="ml-auto font-semibold">{fmt(d.value)}</span>
            <span className="text-muted w-11 text-right">{Math.round((d.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
