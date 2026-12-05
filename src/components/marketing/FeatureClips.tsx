"use client";

import { AirplaneTilt, ArrowsDownUp, Bed, Check, ForkKnife, MapPin, Plus, Star } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { ScribbleRing } from "@/components/brand/Scribbles";
import type { LandingPhotoId } from "@/lib/landingPhotos";

/**
 * Short looping "clips" for the landing page: animated recreations of the real screens (City
 * Guides, the trip planner and the flight/stay search), drawn in code so they stay sharp, light and
 * on-brand. Each plays while it's on screen; with reduced motion it shows a still frame.
 *
 * Every clip is laid out on a fixed W×H stage and scaled to fit its frame.
 */

const W = 880;
const H = 550;

// --- timing helpers ------------------------------------------------------------------------------

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
/** 0→1 progress between a and b ms (eased). */
const seg = (t: number, a: number, b: number) => easeInOut(clamp((t - a) / (b - a)));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

/** The clip's clock: plays (looping) while on screen, pauses off screen, restarts when it comes back. */
function useClip(duration: number, still: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [t, setT] = useState(still);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setT(still);
    let raf = 0;
    let start = 0;
    const tick = (now: number) => {
      if (!start) start = now;
      setT((now - start) % duration);
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        cancelAnimationFrame(raf);
        if (e.isIntersecting) {
          start = 0;
          raf = requestAnimationFrame(tick);
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [duration, still]);
  return [ref, t] as const;
}

/** Fixed-size stage scaled to its container's width. */
function Stage({ children, dark }: { children: React.ReactNode; dark?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.6);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="relative w-full overflow-hidden rounded-[20px]" style={{ aspectRatio: `${W} / ${H}`, background: dark ? "#151f15" : "#e7e3d2" }}>
      <div className="absolute left-0 top-0 origin-top-left" style={{ width: W, height: H, transform: `scale(${scale})` }}>
        {children}
      </div>
    </div>
  );
}

/** The pointer: follows keyframes [time, x, y]; presses at the given times. */
function Cursor({ t, path, clicks }: { t: number; path: [number, number, number][]; clicks: number[] }) {
  let x = path[0][1];
  let y = path[0][2];
  for (let i = 0; i < path.length - 1; i++) {
    const [ta, xa, ya] = path[i];
    const [tb, xb, yb] = path[i + 1];
    if (t >= tb) {
      x = xb;
      y = yb;
    } else if (t >= ta) {
      const p = easeInOut((t - ta) / (tb - ta));
      x = lerp(xa, xb, p);
      y = lerp(ya, yb, p);
      break;
    }
  }
  const pressed = clicks.some((c) => t >= c && t < c + 220);
  const ripple = clicks.find((c) => t >= c && t < c + 500);
  return (
    <>
      {ripple != null && (
        <span
          className="absolute rounded-full border-2 border-[#d1d27b] pointer-events-none"
          style={{ left: x - 18, top: y - 18, width: 36, height: 36, opacity: 1 - (t - ripple) / 500, transform: `scale(${0.4 + ((t - ripple) / 500) * 0.9})` }}
        />
      )}
      <svg width="22" height="26" viewBox="0 0 22 26" className="absolute pointer-events-none drop-shadow" style={{ left: x - 3, top: y - 2, transform: `scale(${pressed ? 0.86 : 1})`, transformOrigin: "3px 2px" }}>
        <path d="M3 2 L3 21 L8 16.5 L11.5 24 L15 22.5 L11.6 15.2 L18 15 Z" fill="#151f15" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    </>
  );
}

/** The real City Guide photos (from /api/landing/photos), fetched once per page. */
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

/**
 * A place's photo in the City Guide film style: its real City Guide photo, or — while that loads,
 * or without Google — a tinted crop of the landing photo.
 */
function Photo({ id, pos, tint, className, style }: { id?: LandingPhotoId; pos: string; tint: string; className?: string; style?: React.CSSProperties }) {
  const photos = useLandingPhotos();
  const url = id ? photos[id] : undefined;
  return (
    <div className={`film-grain absolute overflow-hidden bg-[#222d22] ${className ?? ""}`} style={style}>
      <div className="absolute inset-0" style={{ backgroundImage: "url(/landing/hero.jpg)", backgroundSize: "340%", backgroundPosition: pos, filter: "saturate(0.85) contrast(1.05)", opacity: url ? 0 : 1 }} />
      <div className="absolute inset-0 mix-blend-multiply" style={{ background: tint, opacity: url ? 0 : 1 }} />
      {url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="absolute inset-0 size-full object-cover film-photo animate-[fade-in_500ms_ease-out]" />
      )}
    </div>
  );
}

const fade = (t: number, dur: number) => Math.min(seg(t, 0, 500), 1 - seg(t, dur - 650, dur - 100));

// --- 1. City Guides ------------------------------------------------------------------------------

type Card = { id: LandingPhotoId; name: string; tag: string; pos: string; tint: string };
const ALL: Card[] = [
  { id: "vie-cafe-central", name: "Café Central", tag: "Grand café · $$", pos: "20% 30%", tint: "#e9c98f" },
  { id: "vie-figlmuller", name: "Figlmüller", tag: "Schnitzel institution · $$", pos: "70% 60%", tint: "#d9a77a" },
  { id: "vix-belvedere", name: "Belvedere", tag: "Baroque palace", pos: "50% 10%", tint: "#a9c3d6" },
  { id: "vie-steirereck", name: "Steirereck", tag: "Fine dining · $$$$", pos: "85% 80%", tint: "#c7cba0" },
  { id: "vie-markterei", name: "Markterei", tag: "Market hall", pos: "30% 75%", tint: "#e3b98a" },
  { id: "vix-hotel-motto", name: "Hotel Motto", tag: "Boutique hotel · Mariahilf", pos: "60% 35%", tint: "#cdb6a4" },
];
const COFFEE: Card[] = [
  { id: "vie-cafe-central", name: "Café Central", tag: "Grand café · $$", pos: "20% 30%", tint: "#e9c98f" },
  { id: "vie-cafe-diglas", name: "Café Diglas", tag: "Coffee house · $$", pos: "75% 25%", tint: "#e2b98c" },
  { id: "vie-cafe-sacher", name: "Café Sacher", tag: "Sachertorte · $$$", pos: "40% 85%", tint: "#d8a98c" },
  { id: "vie-jonas-reindl", name: "Jonas Reindl", tag: "Specialty coffee · $", pos: "10% 60%", tint: "#cfc39a" },
];
const CHIPS = ["All", "Coffee", "Dinner", "Sights", "Stays"];

function GuideCard({ c, x, y, o, lift }: { c: Card; x: number; y: number; o: number; lift: number }) {
  return (
    <div className="absolute rounded-[14px] overflow-hidden" style={{ left: x, top: y, width: 258, height: 168, opacity: o, transform: `translateY(${(1 - o) * 10}px) scale(${1 + lift * 0.03})`, boxShadow: lift ? "0 0 0 2px #d1d27b" : undefined }}>
      <Photo id={c.id} pos={c.pos} tint={c.tint} className="inset-0" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
      <div className="absolute left-4 bottom-3 text-[#e7e3d2]">
        <p className="font-serif text-[22px] leading-tight">{c.name}</p>
        <p className="text-[12px] opacity-85">{c.tag}</p>
      </div>
    </div>
  );
}

export function GuideClip() {
  const D = 10000;
  const [ref, t] = useClip(D, 6200);
  const coffee = t >= 1650;
  const outAll = seg(t, 1650, 1950);
  const inCoffee = seg(t, 1950, 2450);
  const modal = seg(t, 3700, 4250);
  const added = t >= 5350;
  const cell = (i: number) => ({ x: 36 + (i % 3) * 272, y: 150 + Math.floor(i / 3) * 182 });
  return (
    <div ref={ref} style={{ opacity: fade(t, D) }}>
      <Stage dark>
        <div className="absolute left-9 top-7 text-[#e7e3d2]">
          <p className="font-serif text-[46px] leading-none">Vienna</p>
        </div>
        <div className="absolute left-9 top-[96px] flex gap-2">
          {CHIPS.map((c) => {
            const on = coffee ? c === "Coffee" : c === "All";
            return (
              <span key={c} className="h-8 px-4 rounded-full text-[14px] grid place-items-center" style={{ background: on ? "#d1d27b" : "rgba(231,227,210,0.1)", color: on ? "#151f15" : "#e7e3d2" }}>
                {c}
              </span>
            );
          })}
        </div>
        {!coffee || outAll < 1
          ? ALL.map((c, i) => <GuideCard key={c.name} c={c} {...cell(i)} o={1 - outAll} lift={0} />)
          : null}
        {coffee &&
          COFFEE.map((c, i) => (
            <GuideCard key={c.name} c={c} {...cell(i)} o={clamp(inCoffee * 1.6 - i * 0.15)} lift={i === 1 ? seg(t, 3250, 3450) * (1 - seg(t, 3700, 3900)) : 0} />
          ))}

        {/* The place view slides in */}
        <div className="absolute inset-0 bg-black/40" style={{ opacity: modal }} />
        <div className="absolute top-5 bottom-5 w-[380px] rounded-[18px] bg-[#e7e3d2] text-[#151f15] overflow-hidden shadow-2xl" style={{ left: lerp(W + 10, 480, modal) }}>
          <Photo id="vie-cafe-diglas" pos="75% 25%" tint="#e2b98c" className="left-0 right-0 top-0 h-[180px]" />
          <div className="absolute left-6 right-6 top-[198px] space-y-2">
            <p className="font-serif text-[30px] leading-tight">Café Diglas</p>
            <p className="text-[13px] text-[#7b7969]">Coffee house · Innere Stadt · $$</p>
            <div className="flex gap-5 pt-2 text-[14px]">
              <span className="underline decoration-[#b3b45a] decoration-2 underline-offset-[6px]">Reviews</span>
              <span className="text-[#7b7969]">On social</span>
              <span className="text-[#7b7969]">Book</span>
              <span className="text-[#7b7969]">Info</span>
            </div>
            <div className="pt-3 space-y-2">
              {[1, 0.86, 0.7].map((w, i) => (
                <div key={i} className="h-2.5 rounded-full bg-[#151f15]/12" style={{ width: `${w * 100}%` }} />
              ))}
            </div>
          </div>
          <div
            className="absolute left-6 bottom-6 h-11 px-5 rounded-full inline-flex items-center gap-2 text-[15px] transition-colors"
            style={{ background: added ? "#d1d27b" : "#151f15", color: added ? "#151f15" : "#fff" }}
          >
            {added ? <Check weight="bold" className="size-4" /> : <Plus weight="bold" className="size-4" />}
            {added ? "Added to your Vienna trip" : "Add to trip"}
          </div>
        </div>

        <Cursor
          t={t}
          path={[
            [0, 640, 470],
            [700, 640, 470],
            [1450, 150, 112],
            [2700, 150, 112],
            [3300, 450, 240],
            [4300, 450, 240],
            [5150, 590, 505],
            [9000, 590, 505],
          ]}
          clicks={[1550, 3550, 5250]}
        />
      </Stage>
    </div>
  );
}

// --- 2. Trip planner -----------------------------------------------------------------------------

const ROW = "absolute rounded-[10px] bg-[#f1eee2] border border-dashed border-[#b3b45a] flex items-center gap-2.5 px-3.5 text-[15px]";

export function PlannerClip() {
  const D = 11500;
  const [ref, t] = useClip(D, 9000);
  // Two places dragged onto Saturday
  const drag1 = seg(t, 1500, 2600);
  const drop1 = t >= 2700;
  const drag2 = seg(t, 3700, 4700);
  const drop2 = t >= 4800;
  // Then the assistant
  const chat = t >= 6000;
  const asked = t >= 6250;
  const thinking = t >= 6500 && t < 7500;
  const reply = "Two curated picks a short walk away:";
  const typed = reply.slice(0, Math.round(clamp((t - 7500) / 700) * reply.length));
  const card = seg(t, 8200, 8700);

  const leftRows = [
    { name: "Belvedere", meta: "Baroque palace", y: 140, icon: Star },
    { name: "Markterei", meta: "Market hall", y: 194, icon: ForkKnife },
    { name: "Kunsthistorisches Museum", meta: "Museum", y: 248, icon: MapPin },
  ];
  const ghost = (row: (typeof leftRows)[number], p: number, toY: number) => (
    <div className={ROW} style={{ left: lerp(40, 560, p), top: lerp(row.y, toY, p), width: 260, height: 44, boxShadow: "0 12px 30px -8px rgba(21,31,21,.35)", transform: `rotate(${Math.sin(p * Math.PI) * -2}deg)` }}>
      <row.icon className="size-4 opacity-60" />
      <span className="font-medium">{row.name}</span>
    </div>
  );

  return (
    <div ref={ref} style={{ opacity: fade(t, D) }}>
      <Stage>
        <div className="absolute left-8 top-6 flex items-baseline gap-3 text-[#151f15]">
          <p className="font-serif text-[42px] leading-none">Vienna</p>
          <p className="text-[14px] text-[#7b7969]">12 Dec – 15 Dec</p>
        </div>

        {/* Left: tabs + saved places (or the assistant) */}
        <div className="absolute left-8 top-[92px] flex items-center gap-5 text-[18px] text-[#7b7969]">
          <span className="size-6 rounded-full" style={{ background: "radial-gradient(circle at 30% 25%, #f7e98b 0%, #c9e3a3 35%, #9fcde0 70%, #e9d6a5 100%)", boxShadow: chat ? "0 0 0 2px #e7e3d2, 0 0 0 3.5px #151f15" : undefined }} />
          <span>Flights</span>
          <span>Stays</span>
          <span>Food</span>
          <span className={chat ? "" : "text-[#151f15] underline decoration-[#151f15] underline-offset-[6px]"}>Explore</span>
        </div>
        {!chat &&
          leftRows.map((r, i) => {
            const moving = (i === 0 && t >= 1450 && !drop1) || (i === 1 && t >= 3650 && !drop2);
            return (
              <div key={r.name} className={ROW} style={{ left: 32, top: r.y, width: 440, height: 44, opacity: moving ? 0.35 : 1 }}>
                {((i === 0 && drop1) || (i === 1 && drop2)) && <span className="absolute left-1.5 top-1.5 size-1.5 rounded-full bg-[#151f15]" />}
                <r.icon className="size-4 opacity-60" />
                <span className="font-medium flex-1">{r.name}</span>
                <span className="text-[13px] text-[#7b7969]">{r.meta}</span>
              </div>
            );
          })}
        {chat && (
          <div className="absolute left-8 top-[134px] w-[440px] h-[390px] rounded-[10px] border border-dashed border-[#b3b45a] p-4 text-[14px] text-[#151f15]">
            {asked && <p className="ml-auto w-fit rounded-2xl rounded-br-md bg-[#fbfaf5] px-3.5 py-2">Coffee near the Belvedere?</p>}
            {asked && (
              <div className="mt-4 flex gap-2.5">
                <span className={`size-6 shrink-0 rounded-full ${thinking ? "ai-thinking" : ""}`} style={{ background: "radial-gradient(circle at 30% 25%, #f7e98b 0%, #c9e3a3 35%, #9fcde0 70%, #e9d6a5 100%)" }} />
                <div className="space-y-2.5 pt-0.5">
                  <p className="text-[#7b7969]">{thinking ? "Looking through our City Guides…" : ""}</p>
                  {!thinking && t >= 7500 && <p className="-mt-6">{typed}</p>}
                  {t >= 8200 && (
                    <div className="space-y-1.5" style={{ opacity: card, transform: `translateY(${(1 - card) * 8}px)` }}>
                      <p>
                        <b>Café Schwarzenberg:</b> a grand Ringstraße coffee house with chandeliers and cake.
                      </p>
                      <div className="relative w-[200px] h-[112px] rounded-[12px] overflow-hidden">
                        <Photo id="vie-cafe-schwarzenberg" pos="65% 30%" tint="#e2b98c" className="inset-0" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                        <p className="absolute left-3 bottom-2 font-serif text-[17px] text-[#e7e3d2]">Café Schwarzenberg</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Right: the itinerary */}
        <div className="absolute left-[520px] top-[92px] flex items-center gap-5 text-[18px]">
          <span className="text-[#151f15] underline underline-offset-[6px]">Itinerary</span>
          <span className="text-[#7b7969]">Map</span>
        </div>
        <div className="absolute left-[520px] top-[134px] w-[328px] h-[390px] rounded-[10px] border border-dashed border-[#b3b45a] px-4 py-3.5 text-[#151f15]">
          <p className="font-semibold text-[15px]">Fri, 12 December</p>
          <div className="mt-2 space-y-2 text-[14px]">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#f1eee2] px-2 py-0.5 text-[12px] text-[#7b7969]">08:30</span>
              <AirplaneTilt className="size-4 opacity-60" /> LHR → VIE
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#f1eee2] px-2 py-0.5 text-[12px] text-[#7b7969]">15:00</span>
              <Bed className="size-4 opacity-60" /> Hotel Motto · check-in
            </div>
          </div>
          <div className="my-3.5 h-px bg-[#d2cdb9]" />
          <p className="font-semibold text-[15px]">Sat, 13 December</p>
          <div className="mt-2 space-y-2 text-[14px]">
            {drop1 && (
              <div className="flex items-center gap-2" style={{ opacity: seg(t, 2700, 2950) }}>
                <span className="rounded-full bg-[#f1eee2] px-2 py-0.5 text-[12px] text-[#7b7969]">10:00</span>
                <Star className="size-4 opacity-60" /> <span className="font-medium">Belvedere</span>
              </div>
            )}
            {drop2 && (
              <div className="flex items-center gap-2" style={{ opacity: seg(t, 4800, 5050) }}>
                <span className="rounded-full bg-[#f1eee2] px-2 py-0.5 text-[12px] text-[#7b7969]">12:30</span>
                <ForkKnife className="size-4 opacity-60" /> <span className="font-medium">Markterei</span>
              </div>
            )}
            {!drop2 && (
              <div className="h-10 rounded-[8px] border border-dashed grid place-items-center text-[13px] text-[#7b7969]" style={{ borderColor: (t > 2000 && t < 2700) || (t > 4200 && t < 4800) ? "#151f15" : "#d2cdb9" }}>
                Drag items here
              </div>
            )}
          </div>
          <div className="my-3.5 h-px bg-[#d2cdb9]" />
          <p className="font-semibold text-[15px]">Sun, 14 December</p>
          <div className="mt-2 h-10 rounded-[8px] border border-dashed border-[#d2cdb9] grid place-items-center text-[13px] text-[#7b7969]">Drag items here</div>
        </div>

        {t >= 1450 && !drop1 && ghost(leftRows[0], drag1, 318)}
        {t >= 3650 && !drop2 && ghost(leftRows[1], drag2, 352)}

        <Cursor
          t={t}
          path={[
            [0, 430, 470],
            [500, 430, 470],
            [1300, 150, 162],
            [1500, 150, 162],
            [2600, 670, 340],
            [3000, 670, 340],
            [3600, 150, 216],
            [3700, 150, 216],
            [4700, 670, 374],
            [5200, 670, 374],
            [5900, 44, 104],
            [10500, 44, 104],
          ]}
          clicks={[1420, 3620, 5950]}
        />
      </Stage>
    </div>
  );
}

// --- 3. Flights & stays at the lowest price -----------------------------------------------------

type Flight = { id: string; airline: string; code: string; color: string; times: string; dur: string; direct: boolean; price: number };
const FLIGHTS: Flight[] = [
  { id: "a", airline: "Austrian", code: "OS", color: "#c8102e", times: "07:05 – 10:20", dur: "2h 15m", direct: true, price: 412 },
  { id: "b", airline: "British Airways", code: "BA", color: "#1e3a6e", times: "11:40 – 14:55", dur: "2h 15m", direct: true, price: 389 },
  { id: "c", airline: "Wizz Air", code: "W6", color: "#c6007e", times: "06:20 – 13:45", dur: "6h 25m", direct: false, price: 268 },
  { id: "d", airline: "easyJet", code: "U2", color: "#ff6600", times: "09:10 – 12:25", dur: "2h 15m", direct: true, price: 297 },
  { id: "e", airline: "Lufthansa", code: "LH", color: "#0a1d3d", times: "13:05 – 18:40", dur: "4h 35m", direct: false, price: 305 },
  { id: "f", airline: "Ryanair", code: "FR", color: "#073590", times: "17:20 – 20:35", dur: "2h 15m", direct: true, price: 284 },
];
const ROW_H = 58;
const ROW_GAP = 8;

export function PriceClip() {
  const D = 13000;
  const [ref, t] = useClip(D, 7900);
  const searched = t >= 1400;
  const loading = t >= 1400 && t < 2200;
  const sortP = seg(t, 3800, 4500);
  const sorted = t >= 3700;
  const directP = seg(t, 5700, 6300);
  const direct = t >= 5600;
  const ring = clamp((t - 6600) / 800);
  const callout = seg(t, 7300, 7700);
  const stays = t >= 9000;
  const staysIn = seg(t, 9000, 9500);

  // Row order: as found → by price → direct only
  const byPrice = [...FLIGHTS].sort((a, b) => a.price - b.price);
  const directOnly = byPrice.filter((f) => f.direct);
  const yOf = (f: Flight) => {
    const i0 = FLIGHTS.indexOf(f);
    const i1 = byPrice.indexOf(f);
    const i2 = f.direct ? directOnly.indexOf(f) : i1;
    const i = direct ? lerp(i1, i2, directP) : lerp(i0, i1, sortP);
    return 150 + i * (ROW_H + ROW_GAP);
  };
  const cheapest = directOnly[0];

  return (
    <div ref={ref} style={{ opacity: fade(t, D) }}>
      <Stage>
        {/* Flights / Stays */}
        <div className="absolute left-8 top-5 flex gap-5 font-serif text-[30px]">
          <span className={stays ? "text-[#7b7969]" : "text-[#151f15]"}>Flights</span>
          <span className={stays ? "text-[#151f15]" : "text-[#7b7969]"}>Stays</span>
        </div>
        <div className="absolute left-8 right-8 top-[70px] h-12 rounded-[12px] border border-[#d2cdb9] bg-[#f1eee2] flex items-center text-[15px] text-[#151f15]">
          <span className="px-4 flex-1">{stays ? "Vienna" : "London (LHR)  ⇄  Vienna (VIE)"}</span>
          <span className="px-4 border-l border-[#d2cdb9] h-full grid place-items-center">12 Dec – 16 Dec</span>
          <span className="px-4 border-l border-[#d2cdb9] h-full grid place-items-center">2 travellers</span>
          <span className="m-1.5 h-9 px-5 rounded-[9px] bg-[#151f15] text-white grid place-items-center">Search</span>
        </div>

        {!stays && (
          <>
            {searched && (
              <div className="absolute left-8 right-8 top-[130px] flex items-center gap-2 text-[13px]" style={{ opacity: seg(t, 2200, 2500) }}>
                <span className="h-7 px-3 rounded-full bg-[#f1eee2] grid place-items-center">Price</span>
                <span className="h-7 px-3 rounded-full grid place-items-center" style={{ background: direct ? "#d1d27b" : "#f1eee2" }}>
                  Direct
                </span>
                <span className="h-7 px-3 rounded-full bg-[#f1eee2] grid place-items-center">Airlines</span>
                <span className="ml-auto h-7 px-3 rounded-full bg-[#f1eee2] inline-flex items-center gap-1.5">
                  <ArrowsDownUp className="size-3.5" /> Sort: {sorted ? "Cheapest" : "Recommended"}
                </span>
              </div>
            )}
            {loading &&
              [0, 1, 2, 3].map((i) => <div key={i} className="absolute left-8 right-8 rounded-[10px] bg-[#f1eee2] animate-pulse" style={{ top: 176 + i * (ROW_H + ROW_GAP), height: ROW_H }} />)}
            {t >= 2200 &&
              FLIGHTS.map((f, i) => {
                const gone = direct && !f.direct ? directP : 0;
                const best = f === cheapest && t >= 6500;
                return (
                  <div
                    key={f.id}
                    className="absolute left-8 right-8 rounded-[10px] flex items-center gap-4 px-4 text-[15px] text-[#151f15]"
                    style={{
                      top: yOf(f) + 26,
                      height: ROW_H,
                      background: best ? "#eef0c6" : "#f1eee2",
                      opacity: clamp(seg(t, 2200 + i * 80, 2600 + i * 80) - gone),
                    }}
                  >
                    <span className="size-8 rounded-full grid place-items-center text-[11px] font-semibold text-white" style={{ background: f.color }}>
                      {f.code}
                    </span>
                    <span className="w-[150px]">{f.airline}</span>
                    <span className="w-[130px] tabular-nums text-[#7b7969]">{f.times}</span>
                    <span className="flex-1 text-[#7b7969] text-[14px]">
                      {best && callout > 0 ? (
                        // The saving, shown in the cheapest flight's own row
                        <span className="inline-block rounded-full bg-[#151f15] text-[#e7e3d2] px-3 py-1 text-[13px]" style={{ opacity: callout, transform: `translateY(${(1 - callout) * 4}px)` }}>
                          <b className="text-[#d1d27b]">£128 less</b> than the first flight you saw
                        </span>
                      ) : (
                        <>
                          {f.dur} · {f.direct ? "Direct" : "1 stop"}
                        </>
                      )}
                    </span>
                    <span className="relative w-[64px] text-right font-semibold tabular-nums">
                      £{f.price}
                      {best && ring > 0 && (
                        <ScribbleRing className="absolute -left-3 -right-3 -top-3 -bottom-3 w-[calc(100%+1.5rem)] h-[calc(100%+1.5rem)] text-[#151f15]" />
                      )}
                    </span>
                    <span className="h-8 px-4 rounded-full bg-[#151f15] text-white text-[13px] grid place-items-center">Book</span>
                  </div>
                );
              })}
          </>
        )}

        {stays && (
          <div className="absolute left-8 right-8 top-[134px] grid grid-cols-3 gap-4" style={{ opacity: staysIn, transform: `translateY(${(1 - staysIn) * 10}px)` }}>
            {[
              { id: "vix-max-brown" as const, n: "Max Brown 7th District", p: 119, pos: "15% 40%", tint: "#cdbfa8", note: "" },
              { id: "vix-hotel-motto" as const, n: "Hotel Motto", p: 148, pos: "60% 35%", tint: "#cdb6a4", note: "↓ £22 since you saved it" },
              { id: "vix-25hours" as const, n: "25hours Hotel", p: 176, pos: "80% 15%", tint: "#b9c4cc", note: "" },
            ].map((h, i) => (
              <div key={h.n} className="rounded-[14px] overflow-hidden bg-[#f1eee2] text-[#151f15]" style={{ opacity: seg(t, 9100 + i * 150, 9500 + i * 150) }}>
                <div className="relative h-[180px]">
                  <Photo id={h.id} pos={h.pos} tint={h.tint} className="inset-0" />
                </div>
                <div className="p-4 space-y-1">
                  <p className="font-semibold text-[16px]">{h.n}</p>
                  <p className="text-[13px] text-[#7b7969]">★ 4.{6 + (i % 3)} · Vienna</p>
                  <p className="pt-2 text-[22px] font-semibold">
                    £{h.p} <span className="text-[13px] font-normal text-[#7b7969]">a night</span>
                  </p>
                  {h.note ? (
                    <span className="inline-block rounded-full bg-[#d1d27b] px-2.5 py-0.5 text-[12px]" style={{ opacity: seg(t, 10200, 10600) }}>
                      {h.note}
                    </span>
                  ) : (
                    <span className="inline-block h-[22px]" />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <Cursor
          t={t}
          path={[
            [0, 520, 480],
            [600, 520, 480],
            [1300, 806, 94],
            [3000, 806, 94],
            [3600, 790, 144],
            [4800, 790, 144],
            [5500, 162, 144],
            [8300, 162, 144],
            [8900, 188, 40],
            [9600, 188, 40],
            [10400, 470, 410],
            [12500, 470, 410],
          ]}
          clicks={[1350, 3700, 5600, 8950]}
        />
      </Stage>
    </div>
  );
}
