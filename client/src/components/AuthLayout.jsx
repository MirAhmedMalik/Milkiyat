import Logo, { Star } from "./Logo";
import { ThemeButton } from "./controls";
import { photo } from "../lib/format";

const IMG = "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1200&q=75&auto=format&fit=crop";

export default function AuthLayout({ title, text, children }) {
  return (
    <div className="min-h-dvh grid lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-5 sm:px-10 py-6">
        <div className="flex items-center justify-between"><Logo /><ThemeButton /></div>
        <main id="main" className="flex-1 grid place-items-center py-10">
          <div className="w-full max-w-[400px] animate-rise">
            <h1 className="text-[34px] leading-tight font-extrabold">{title}</h1>
            <p className="text-muted mt-2 mb-8">{text}</p>
            {children}
          </div>
        </main>
      </div>
      <aside className="hidden lg:block relative m-4 rounded-[28px] overflow-hidden bg-deep">
        <img src={photo(IMG, 1200)} alt="" className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#042119] via-[#042119]/40 to-transparent" />
        <div className="khatam absolute inset-0 opacity-10" />
        <div className="absolute inset-x-10 bottom-10 text-white">
          <Star className="w-12 h-12 text-gold mb-5" />
          <p className="font-display font-bold text-[34px] leading-[1.12] tracking-tight max-w-md">One home, thousands of owners. Start with a single tile.</p>
        </div>
      </aside>
    </div>
  );
}
