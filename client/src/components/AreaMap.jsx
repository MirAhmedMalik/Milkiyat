import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const pin = (text, on) => L.divIcon({ className: "", html: `<span class="pin${on ? " on" : ""}">${text}</span>`, iconSize: [0, 0] });

function Fit({ points }) {
  const map = useMap();
  const key = points.map((p) => p.id).join();
  useEffect(() => {
    if (points.length === 1) map.setView([points[0].lat, points[0].lng], 13);
    else if (points.length) map.fitBounds(points.map((p) => [p.lat, p.lng]), { padding: [50, 50], maxZoom: 13 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, map]);
  return null;
}

function Focus({ point }) {
  const map = useMap();
  useEffect(() => { if (point) map.flyTo([point.lat, point.lng], Math.max(map.getZoom(), 12), { duration: 0.8 }); }, [point, map]);
  return null;
}

export default function AreaMap({ points, activeId, onPick, popup, className, scroll = true, focus }) {
  return (
    <MapContainer center={[30.8, 71.5]} zoom={6} scrollWheelZoom={scroll} className={className}>
      <TileLayer url="https://tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' />
      <Fit points={points} />
      <Focus point={focus} />
      {points.map((p) => (
        <Marker key={p.id} position={[p.lat, p.lng]} icon={pin(`${Number(p.expectedYield).toFixed(1)}%`, p.id === activeId)} title={p.title} zIndexOffset={p.id === activeId ? 1000 : 0} eventHandlers={{ click: () => onPick?.(p.id) }}>
          {popup && <Popup minWidth={230}>{popup(p)}</Popup>}
        </Marker>
      ))}
    </MapContainer>
  );
}
