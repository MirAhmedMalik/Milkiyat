import { useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { useCompare } from "../context/compare";
import { useApi } from "../lib/api";
import { Photo } from "./PropertyCard";
import { Button } from "./ui";

export default function CompareBar() {
  const { ids, toggle, clear } = useCompare();
  const { pathname } = useLocation();
  const { data } = useApi(ids.length ? "/properties" : null);
  const list = ids.map((id) => data?.find((p) => p.id === id)).filter(Boolean);
  const show = list.length > 0 && pathname !== "/compare";
  return (
    <AnimatePresence>
      {show && (
        <motion.div initial={{ y: 120 }} animate={{ y: 0 }} exit={{ y: 120 }} transition={{ type: "spring", damping: 26, stiffness: 260 }} className="no-print fixed z-40 bottom-4 inset-x-4 mx-auto max-w-xl bg-deep text-white rounded-[20px] shadow-pop p-3 flex items-center gap-3 border border-white/10">
          <div className="flex gap-2 flex-1 min-w-0">
            {list.map((p) => (
              <button key={p.id} type="button" onClick={() => toggle(p.id)} aria-label={`Remove ${p.title}`} className="relative group">
                <Photo src={p.imageUrl} alt="" w={120} className="w-12 h-12 rounded-xl" />
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-white text-[#0c1f1a] grid place-items-center"><X className="w-3 h-3" /></span>
              </button>
            ))}
            {list.length < 2 && <span className="self-center text-sm text-white/70 ml-1">Add one more to compare</span>}
          </div>
          <button type="button" onClick={clear} className="text-sm text-white/70 hover:text-white px-2">Clear</button>
          <Button to="/compare" variant="gold" size="sm">Compare {list.length}</Button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
