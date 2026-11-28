import { Heart } from "lucide-react";
import { useApi } from "../../lib/api";
import { Button, Empty, Load, Skeletons } from "../../components/ui";
import PropertyCard from "../../components/PropertyCard";
import DashHead from "../../components/DashHead";

export default function Favorites() {
  const q = useApi("/watchlist");
  return (
    <>
      <DashHead title="Favorites" text="Properties you are keeping an eye on." />
      <Load q={q} skeleton={<div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-6"><Skeletons n={3} className="h-[420px]" /></div>}>{(d) => d.properties.length === 0 ? <Empty icon={Heart} title="No favorites yet" text="Tap the heart on any listing to save it here." action={<Button to="/properties">Browse properties</Button>} /> : <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-6">{d.properties.map((p, i) => <PropertyCard key={p.id} p={p} index={i} />)}</div>}</Load>
    </>
  );
}
