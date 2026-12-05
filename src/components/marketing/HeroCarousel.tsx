"use client";

import { Photo } from "./FeatureClips";

/**
 * A strip of curated places drifting across under the landing headline: landscape film photos, with a
 * few cards letting their name fade in and out in turn. Endless: the cards are drawn twice and the
 * strip slides by half its length, then repeats. Stands still with reduced motion.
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

/** Cards whose name fades in and out (the rest are just photos), and when each one's caption shows. */
const CAPTIONED: Record<number, number> = { 1: 0, 4: 3.2, 7: 6.4, 10: 9.6 };
const CAPTION_CYCLE = 12.8; // seconds for all four to take a turn

function Card({ p, i }: { p: (typeof PLACES)[number]; i: number }) {
  const delay = CAPTIONED[i % PLACES.length];
  return (
    // Landscape, and sized by screen height too, so the hero (and the start of the next section) fits on shorter screens
    <div className="relative shrink-0 w-[clamp(150px,25svh,300px)] aspect-[4/3] rounded-2xl overflow-hidden shadow-[0_18px_40px_-18px_rgba(0,0,0,0.6)] ring-1 ring-white/10">
      <Photo pos={p.pos} tint={p.tint} className="inset-0" />
      {delay != null && (
        // The name fades in for a moment, then out again, one card after another
        <div
          className="absolute inset-0 flex items-end opacity-0 animate-[caption-fade_var(--cycle)_ease-in-out_infinite] motion-reduce:animate-none motion-reduce:opacity-100"
          style={{ animationDelay: `${delay}s`, ["--cycle" as string]: `${CAPTION_CYCLE}s` }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
          <div className="relative px-3.5 pb-3 text-left text-guide-ink">
            <p className="font-serif text-[clamp(14px,2.2svh,20px)] leading-[1.1]">{p.name}</p>
            <p className="mt-0.5 text-[clamp(10px,1.4svh,12px)] text-guide-ink/80">
              {p.tag} · {p.city}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export function HeroCarousel() {
  return (
    // Phones: full width. Larger screens: the same width as the topbar above it.
    <div className="sm:px-6 lg:px-[4%]">
      <div
        aria-label="Some of the places in our City Guides"
        className="relative w-full overflow-hidden sm:rounded-2xl [mask-image:linear-gradient(90deg,transparent,#000_5%,#000_95%,transparent)]"
      >
        <div className="flex w-max gap-4 py-3 animate-[hero-marquee_80s_linear_infinite] hover:[animation-play-state:paused] motion-reduce:animate-none">
          {[...PLACES, ...PLACES].map((p, i) => (
            <Card key={i} p={p} i={i} />
          ))}
        </div>
      </div>
    </div>
  );
}
