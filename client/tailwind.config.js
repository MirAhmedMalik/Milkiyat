const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        bg: v("bg"), surface: v("surface"), soft: v("soft"), line: v("line"),
        ink: v("ink"), muted: v("muted"),
        brand: v("brand"), "brand-ink": v("brand-ink"), deep: v("deep"),
        gold: v("gold"), "gold-ink": v("gold-ink"),
        good: v("good"), bad: v("bad"), warn: v("warn"),
      },
      fontFamily: {
        display: ["'Bricolage Grotesque Variable'", "system-ui", "sans-serif"],
        body: ["'Hanken Grotesk Variable'", "system-ui", "sans-serif"],
        urdu: ["'Noto Nastaliq Urdu'", "serif"],
      },
      borderRadius: { card: "20px", btn: "12px" },
      boxShadow: {
        card: "0 1px 2px rgb(6 51 40 / 0.05), 0 8px 24px -16px rgb(6 51 40 / 0.18)",
        lift: "0 24px 48px -20px rgb(6 51 40 / 0.35)",
        pop: "0 30px 80px -20px rgb(0 0 0 / 0.45)",
      },
      keyframes: {
        rise: { from: { opacity: "0", transform: "translateY(12px)" }, to: { opacity: "1", transform: "none" } },
        pop: { from: { opacity: "0", transform: "scale(.96)" }, to: { opacity: "1", transform: "none" } },
        shimmer: { from: { backgroundPosition: "200% 0" }, to: { backgroundPosition: "-200% 0" } },
      },
      animation: {
        rise: "rise .5s cubic-bezier(.16,1,.3,1) both",
        pop: "pop .22s cubic-bezier(.16,1,.3,1) both",
        shimmer: "shimmer 1.6s linear infinite",
      },
    },
  },
  plugins: [],
};
