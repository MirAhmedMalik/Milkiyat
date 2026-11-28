import { createContext, useContext, useEffect, useState } from "react";
import { useToast } from "./toast";

const Ctx = createContext(null);
export const useCompare = () => useContext(Ctx);
const read = (k) => { try { const v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v.filter(Number.isInteger) : []; } catch { return []; } };

// Properties picked for comparison, plus the ones viewed lately. Kept on this device.
export function CompareProvider({ children }) {
  const toast = useToast();
  const [ids, setIds] = useState(() => read("milkiyat_compare"));
  const [recent, setRecent] = useState(() => read("milkiyat_recent"));
  useEffect(() => localStorage.setItem("milkiyat_compare", JSON.stringify(ids)), [ids]);
  useEffect(() => localStorage.setItem("milkiyat_recent", JSON.stringify(recent)), [recent]);

  const toggle = (id) => {
    if (ids.includes(id)) return setIds(ids.filter((x) => x !== id));
    if (ids.length >= 4) return toast("You can compare up to 4 properties", "bad");
    setIds([...ids, id]);
  };
  const viewed = (id) => setRecent((r) => (r[0] === id ? r : [id, ...r.filter((x) => x !== id)].slice(0, 8)));
  return <Ctx.Provider value={{ ids, toggle, clear: () => setIds([]), recent, viewed }}>{children}</Ctx.Provider>;
}
