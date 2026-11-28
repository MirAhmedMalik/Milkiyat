import { useId, useMemo } from "react";

// The Milkiyat picture of ownership: a photo cut into tiles. Tiles you own
// light up; the rest stay muted.
export default function Mosaic({ src, alt, cols = 20, rows = 14, filled, className }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const order = useMemo(() => {
    const n = cols * rows;
    const a = Array.from({ length: n }, (_, i) => i);
    let s = 11;
    for (let i = n - 1; i > 0; i--) {
      s = (s * 16807) % 2147483647;
      const j = s % (i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    const rank = new Array(n);
    a.forEach((tile, k) => { rank[tile] = k; });
    return rank;
  }, [cols, rows]);
  const T = 20;
  const W = cols * T;
  const H = rows * T;
  const tiles = order.map((rank, i) => {
    const x = (i % cols) * T;
    const y = Math.floor(i / cols) * T;
    return <rect key={i} x={x + 0.7} y={y + 0.7} width={T - 1.4} height={T - 1.4} rx="3" style={{ opacity: rank < filled ? 1 : 0, transition: "opacity .35s" }} fill="#fff" />;
  });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label={alt} preserveAspectRatio="xMidYMid slice">
      <defs>
        <mask id={`m${id}`}>{tiles}</mask>
        <pattern id={`g${id}`} width={T} height={T} patternUnits="userSpaceOnUse"><rect x="0.7" y="0.7" width={T - 1.4} height={T - 1.4} rx="3" fill="#fff" /></pattern>
        <mask id={`k${id}`}><rect width={W} height={H} fill={`url(#g${id})`} /></mask>
        <filter id={`f${id}`}><feColorMatrix type="saturate" values="0.05" /></filter>
      </defs>
      <g mask={`url(#k${id})`}>
        <image href={src} width={W} height={H} preserveAspectRatio="xMidYMid slice" filter={`url(#f${id})`} />
        <rect width={W} height={H} fill="#063328" opacity=".5" />
      </g>
      <g mask={`url(#m${id})`}>
        <image href={src} width={W} height={H} preserveAspectRatio="xMidYMid slice" />
      </g>
    </svg>
  );
}
