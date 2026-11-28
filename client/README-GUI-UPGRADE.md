# Milkiyat GUI upgrade — what changed and how to apply it

## How to apply
1. Delete your current `client/src/` folder and replace it with the `src/`
   folder in this zip.
2. Copy `tailwind.config.js` into `client/` (next to `package.json`, as a
   sibling of `src/` — NOT inside `src/`). If you already have a
   `tailwind.config.js`, back it up first, since this one adds new color
   shades, shadows, and animation tokens the new components rely on
   (`deed-green-light`, `shadow-card`, `animate-fade-up`, etc).
3. No new npm packages were added — everything still runs on
   `react-router-dom` and `recharts`, which you already had installed.
   `npm install` isn't required, just `npm run dev`.
4. This was test-built with `vite build` against your described stack and
   compiled clean — but double check your real `tailwind.config.js` doesn't
   define conflicting values before overwriting it.

## What changed, by file

**Design tokens (`tailwind.config.js`, `index.css`)**
- Added `deed-green-light/dark`, `deed-gold-light/dark` for proper
  hover/active states (previously referenced in Button.jsx but never
  defined).
- Added `shadow-card` / `shadow-card-hover` / `shadow-pop` so elevation is
  consistent instead of ad-hoc `shadow-md` scattered around.
- Added a shimmer `.skeleton` class (replaces flat `animate-pulse` gray
  blocks) and a custom `.deed-slider` thumb style for the investment
  slider (previously the bare browser default).
- Added `fade-up` / `scale-in` / `toast-in` keyframes for a few deliberate,
  purposeful motion moments — not scattered hover animations everywhere.

**Components**
- `OwnershipRing` — now animates its fill in smoothly and uses a subtle
  gradient stroke instead of a flat gold line. This is your signature
  brand mark, so it got the most polish.
- `Navbar` — was missing a mobile nav entirely (links just disappeared
  below `sm`). Added a proper hamburger menu, a small seal-mark icon next
  to the wordmark, and a scroll-aware backdrop blur.
- `Card` — added an optional `hover` prop for lift/border/shadow on
  hover, used consistently instead of one-off hover classes per page.
- `Button` — added shadow + press feedback (`active:scale-[0.98]`).
- `PageContainer` — fixed a real bug: `KycVerification` was passing
  `max-w-2xl` through `className`, but that was appended after the
  hardcoded `max-w-6xl`, so the override wasn't reliable (two `max-w-*`
  classes at the same specificity is a tie decided by CSS source order,
  not by which one appears "later" in the JSX). Replaced with an explicit
  `maxWidth` prop.
- New `Toast.jsx` — replaces the blocking `alert()` that fired on a
  failed investment call, with a small dismissible banner.

**Pages**
- `Marketplace` — hero now shows a real, data-derived stat line (property
  count + average yield, computed from what's actually loaded — no
  invented copy), sticky filter bar, image zoom-on-hover, a yield chip
  overlaid on each property photo, staggered card entrance, and a proper
  empty state instead of a bare sentence.
- `PropertyDetail` — the calculator card is now sticky on desktop so it
  stays visible while scrolling a long description, the slider has a
  real custom thumb, and failed investments surface as a toast instead of
  a browser `alert()`.
- `KycVerification` — added a 3-step progress indicator (Upload → Review
  → Verified), refined the drag state, and low-confidence fields now get
  a colored border + a small "needs review" pill instead of just a dot.
- `Dashboard` — stat cards got icons, the KYC banner got an icon, and the
  pie chart's colors were switched from stock blue/emerald hexes to
  brand-derived greens/golds so it doesn't clash with the rest of the UI.
