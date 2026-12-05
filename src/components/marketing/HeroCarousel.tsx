"use client";

import { useEffect, useState } from "react";
import type { LandingPhotoId } from "@/lib/landingPhotos";
import { Photo } from "./FeatureClips";

/**
 * A strip of curated places drifting across under the landing headline: landscape film photos, with a
 * few cards letting their name fade in and out in turn. Endless: the cards are drawn twice and the
 * strip slides by half its length, then repeats. Stands still with reduced motion.
 */

/** 15 places from across the City Guides (their real photos come from /api/landing/photos). */
const PLACES: { id: LandingPhotoId; name: string; tag: string; city: string; pos: string; tint: string }[] = [
  { id: "vie-cafe-central", name: "Café Central", tag: "Grand café", city: "Vienna", pos: "20% 30%", tint: "#e9c98f" },
  { id: "ny-via-carota", name: "Via Carota", tag: "Italian", city: "New York", pos: "70% 60%", tint: "#d9a77a" },
  { id: "mel-disciple-roasters", name: "Disciple Roasters", tag: "Specialty roaster", city: "Melbourne", pos: "10% 60%", tint: "#cfc39a" },
  { id: "vix-belvedere", name: "Belvedere", tag: "Baroque palace", city: "Vienna", pos: "50% 10%", tint: "#a9c3d6" },
  { id: "ny-pdt", name: "Please Don't Tell", tag: "Hidden speakeasy", city: "New York", pos: "85% 80%", tint: "#9c8fae" },
  { id: "mel-maison-bake", name: "Maison Bake", tag: "Laneway pâtisserie", city: "Melbourne", pos: "40% 85%", tint: "#e2b98c" },
  { id: "vie-figlmuller", name: "Figlmüller", tag: "Schnitzel institution", city: "Vienna", pos: "60% 35%", tint: "#d8a98c" },
  { id: "nyx-moma", name: "Museum of Modern Art", tag: "Modern art", city: "New York", pos: "30% 15%", tint: "#b9c4cc" },
  { id: "mel-slowpoke", name: "Slowpoke Lounge", tag: "Rooftop lounge", city: "Melbourne", pos: "75% 25%", tint: "#c7cba0" },
  { id: "vix-hotel-motto", name: "Hotel Motto", tag: "Boutique hotel", city: "Vienna", pos: "15% 40%", tint: "#cdb6a4" },
  { id: "ny-buvette", name: "Buvette", tag: "French café", city: "New York", pos: "90% 50%", tint: "#e3b98a" },
  { id: "mel-chae", name: "Chae", tag: "Korean tasting", city: "Melbourne", pos: "45% 55%", tint: "#cdbfa8" },
  { id: "vie-cafe-sacher", name: "Café Sacher", tag: "Sachertorte", city: "Vienna", pos: "55% 70%", tint: "#d8a98c" },
  { id: "ny-carbone", name: "Carbone", tag: "Italian-American", city: "New York", pos: "25% 45%", tint: "#c89a86" },
  { id: "mel-waxflower", name: "Waxflower", tag: "Wine & vinyl", city: "Melbourne", pos: "80% 65%", tint: "#b9a6a0" },
];

/** The real photos, fetched once per page (cached for hours on the server). */
let photosOnce: Promise<Record<string, string>> | null = null;
function useLandingPhotos() {
  const [photos, setPhotos] = useState<Record<string, string>>({});
  useEffect(() => {
    photosOnce ??= fetch("/api/landing/photos")
      .then((r) => (r.ok ? r.json() : { photos: {} }))
      .then((d) => (d.photos ?? {}) as Record<string, string>)
      .catch(() => ({}));
    let live = true;
    photosOnce.then((p) => live && setPhotos(p));
    return () => {
      live = false;
    };
  }, []);
  return photos;
}

/** Cards whose name fades in and out (the rest are just photos), and when each one's caption shows. */
const CAPTIONED: Record<number, number> = { 1: 0, 4: 3.2, 7: 6.4, 10: 9.6, 13: 12.8 };
const CAPTION_CYCLE = 16; // seconds for all five to take a turn

function Card({ p, i, url }: { p: (typeof PLACES)[number]; i: number; url?: string }) {
  const delay = CAPTIONED[i % PLACES.length];
  return (
    // Landscape, and sized by screen height too, so the hero (and the start of the next section) fits on shorter screens
    <div className="relative shrink-0 w-[clamp(150px,25svh,300px)] aspect-[4/3] rounded-2xl overflow-hidden shadow-[0_18px_40px_-18px_rgba(0,0,0,0.6)] ring-1 ring-white/10">
      {/* The place's real City Guide photo; a tinted crop of the landing photo until it loads */}
      <Photo pos={p.pos} tint={p.tint} className="inset-0" />
      {url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" loading="lazy" className="absolute inset-0 size-full object-cover film-photo animate-[fade-in_600ms_ease-out]" />
      )}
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
  const photos = useLandingPhotos();
  return (
    // Phones: full width. Larger screens: the same width as the topbar above it.
    <div className="sm:px-6 lg:px-[4%]">
      <div
        aria-label="Some of the places in our City Guides"
        className="relative w-full overflow-hidden sm:rounded-2xl [mask-image:linear-gradient(90deg,transparent,#000_5%,#000_95%,transparent)]"
      >
        <div className="flex w-max gap-4 py-3 animate-[hero-marquee_80s_linear_infinite] hover:[animation-play-state:paused] motion-reduce:animate-none">
          {[...PLACES, ...PLACES].map((p, i) => (
            <Card key={i} p={p} i={i} url={photos[p.id]} />
          ))}
        </div>
      </div>
    </div>
  );
}
