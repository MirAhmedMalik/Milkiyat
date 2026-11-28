import { createContext, useCallback, useContext, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CircleCheck, CircleAlert, X } from "lucide-react";

const Ctx = createContext(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }) {
  const [list, setList] = useState([]);
  const close = useCallback((id) => setList((l) => l.filter((t) => t.id !== id)), []);
  const show = useCallback((message, tone = "good") => {
    const id = Math.random();
    setList((l) => [...l.slice(-2), { id, message, tone }]);
    setTimeout(() => close(id), tone === "bad" ? 6500 : 4000);
  }, [close]);

  return (
    <Ctx.Provider value={show}>
      {children}
      <div className="fixed z-[90] bottom-20 md:bottom-6 inset-x-4 md:left-auto md:right-6 md:w-[380px] space-y-2 pointer-events-none" aria-live="polite">
        <AnimatePresence>
          {list.map((t) => (
            <motion.div key={t.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 30 }} className="pointer-events-auto flex items-start gap-3 rounded-2xl bg-surface border border-line shadow-pop p-4">
              {t.tone === "bad" ? <CircleAlert className="w-5 h-5 text-bad shrink-0" /> : <CircleCheck className="w-5 h-5 text-good shrink-0" />}
              <p className="text-sm font-medium flex-1">{t.message}</p>
              <button onClick={() => close(t.id)} aria-label="Dismiss" className="text-muted hover:text-ink"><X className="w-4 h-4" /></button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}
