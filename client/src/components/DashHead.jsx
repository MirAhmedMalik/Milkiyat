export default function DashHead({ title, text, children }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
      <div><h1 className="text-[30px] font-extrabold leading-tight">{title}</h1>{text && <p className="text-muted mt-1">{text}</p>}</div>
      {children && <div className="no-print flex flex-wrap gap-2 shrink-0">{children}</div>}
    </div>
  );
}
