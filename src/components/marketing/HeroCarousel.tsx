"use client";

import { Photo } from "./FeatureClips";

/**
 * A strip of curated places drifting across under the landing headline, in the City Guide card style
 * (film photo, name in serif, what it is and where). Endless: the cards are drawn twice and the strip
 * slides by half its length, then repeats. Stands still with reduced motion.
 */

const PLACES = [
  { name: "Café Central", tag: "Grand café", city: "Vienna", pos: "20% 30%", tint: "#e9c98f" },
  { name: "Via Carota", tag: "Italian", city: "New York", pos: "70% 60%", tint: "#d9a77a" },
  { name: "Disciple Roasters", tag: "Specialty roaster", city: "Melbourne", pos: "10% 60%", tint: "#cfc39a" },
  { name: "Belvedere", tag: "Baroque palace", city: "Vienna", pos: "50% 10%", tint: "#a9c3d6" },
  { name: "Please Don't Tell", tag: "Hidden speakeasy", city: "New York", pos: "85% 80%", tint: "#9c8fae" },
  { name: "Maison Bake", tag: "Laneway pâtisserie", city: "Melbourne", pos: "40% 85%", tint: "#e2b98c" },
  { name: "Figlmüller", tag: "Schnitzel institution", city: "Vienna", pos: "60% 35%", tint: "#d8a98c" },
  { name: "Museum of Modern Art", tag: "Modern art", city: "New York", pos: "30% 15%", tint: "#b9c4cc" },
  { name: "Slowpoke Lounge", tag: "Rooftop lounge", city: "Melbourne", pos: "75% 25%", tint: "#c7cba0" },
  { name: "Hotel Motto", tag: "Boutique hotel", city: "Vienna", pos: "15% 40%", tint: "#cdb6a4" },
  { name: "Buvette", tag: "Gastrothèque", city: "New York", pos: "90% 50%", tint: "#e3b98a" },
  { name: "Chae", tag: "Korean tasting", city: "Melbourne", pos: "45% 55%", tint: "#cdbfa8" },
];

function Card({ p }: { p: (typeof PLACES)[number] }) {
  return (
    // Sized by screen height too, so the hero (and the start of the next section) fits on shorter screens
    <div className="relative shrink-0 w-[clamp(112px,17svh,200px)] aspect-[5/6] rounded-2xl overflow-hidden shadow-[0_18px_40px_-18px_rgba(0,0,0,0.6)] ring-1 ring-white/10">
      <Photo pos={p.pos} tint={p.tint} className="inset-0" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
      <div className="absolute left-3.5 right-3.5 bottom-3 text-left text-guide-ink">
        <p className="font-serif text-[clamp(14px,2.2svh,21px)] leading-[1.1]">{p.name}</p>
        <p className="mt-1 text-[clamp(10px,1.4svh,12px)] text-guide-ink/80">
          {p.tag} · {p.city}
        </p>
      </div>
    </div>
  );
}

export function HeroCarousel() {
  return (
    <div
      aria-label="Some of the places in our City Guides"
      className="relative w-full overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]"
    >
      <div className="flex w-max gap-3 sm:gap-4 lg:gap-5 py-3 animate-[hero-marquee_70s_linear_infinite] hover:[animation-play-state:paused] motion-reduce:animate-none">
        {[...PLACES, ...PLACES].map((p, i) => (
          <Card key={i} p={p} />
        ))}
      </div>
    </div>
  );
}
