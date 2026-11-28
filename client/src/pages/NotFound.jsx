import { Button } from "../components/ui";
import { Star } from "../components/Logo";

export default function NotFound() {
  return <div className="wrap py-24 text-center"><Star className="w-16 h-16 mx-auto text-gold" /><h1 className="text-[40px] font-extrabold mt-6">This page does not exist</h1><p className="text-muted text-lg mt-2">The link may be old or mistyped.</p><div className="flex justify-center gap-3 mt-8"><Button to="/">Go home</Button><Button to="/properties" variant="outline">Browse properties</Button></div></div>;
}
