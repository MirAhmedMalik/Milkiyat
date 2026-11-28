import { createContext, useContext, useEffect, useMemo, useState } from "react";

const Ctx = createContext(null);
export const usePrefs = () => useContext(Ctx);

// Prices are stored in US dollars. This rate only changes how they are shown.
export const PKR_RATE = Number(import.meta.env.VITE_PKR_RATE) || 280;

export function PrefsProvider({ children }) {
  const [theme, setTheme] = useState(() => (document.documentElement.classList.contains("dark") ? "dark" : "light"));
  const [currency, setCurrency] = useState(() => (localStorage.getItem("milkiyat_currency") === "PKR" ? "PKR" : "USD"));

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("milkiyat_theme", theme);
  }, [theme]);
  useEffect(() => localStorage.setItem("milkiyat_currency", currency), [currency]);

  const value = useMemo(() => {
    const money = (n, { compact = false, cents } = {}) => {
      let x = Number(n) || 0;
      if (currency === "PKR") x *= PKR_RATE;
      const sign = x < 0 ? "-" : "";
      x = Math.abs(x);
      const unit = currency === "PKR" ? "Rs " : "$";
      if (compact && x >= 10000) return sign + unit + new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(x);
      const d = cents ?? (currency === "USD" && x < 1000 && x % 1 !== 0) ? 2 : 0;
      return sign + unit + x.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
    };
    return { theme, currency, money, toggleTheme: () => setTheme((t) => (t === "dark" ? "light" : "dark")), setTheme, setCurrency, toggleCurrency: () => setCurrency((c) => (c === "USD" ? "PKR" : "USD")) };
  }, [theme, currency]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
