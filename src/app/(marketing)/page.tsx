import Link from "next/link";
import { ScribbleBullet, ScribbleRing } from "@/components/brand/Scribbles";
import { GuideClip, PlannerClip, PriceClip } from "@/components/marketing/FeatureClips";
import { HeroCarousel } from "@/components/marketing/HeroCarousel";
import { HeroBackground, MarketingNav } from "@/components/marketing/MarketingNav";
import { RotatingWord } from "@/components/marketing/RotatingWord";
import { HERO_WORDS } from "@/lib/brand";

const JOIN = process.env.NEXT_PUBLIC_SUPABASE_URL ? "/login?mode=signup" : "/home";

const FEATURES = [
  {
    id: "guides",
    eyebrow: "Curated city guides",
    title: "Places worth the trip, picked by people who've been.",
    body: "Every restaurant, café, sight and stay is hand-picked — no crowdsourced lists, no sponsored spots. Filter by what you're in the mood for and add favourites to your trip in one tap.",
    points: ["Hand-picked food, sights and stays", "Filter by coffee, dinner, drinks and more", "Add a place to your trip in one tap"],
    Clip: GuideClip,
  },
  {
    id: "planner",
    eyebrow: "Trip planning",
    title: "Plan every day of the trip on one page.",
    body: "Flights, stays and saved places sit side by side. Drag them onto your days, see every stop on the map, and ask the assistant for ideas grounded in our guides.",
    points: ["Drag-and-drop itinerary and map", "An AI assistant that knows our guides", "Invite friends to plan with you"],
    Clip: PlannerClip,
  },
  {
    id: "prices",
    eyebrow: "Flights & stays",
    title: "Find the lowest price, without the clutter.",
    body: "Search flights and hotels in one clean list. Sort by price, cut to direct flights, and we keep checking the prices on your saved trip so you know when they drop.",
    points: ["Compare airlines and booking sites", "Filter by stops, times, stars and more", "Price checks on everything you save"],
    Clip: PriceClip,
  },
];

export default function LandingPage() {
  return (
    <div className="bg-canvas text-ink">
      {/* Hero: a little shorter than the screen, so the next section peeks above the fold */}
      <section className="relative min-h-[calc(100svh-120px)] overflow-hidden isolate text-guide-ink">
        <HeroBackground />
        {/* The photo fades into the cream of the next section */}
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-[22svh] bg-gradient-to-b from-transparent via-canvas/60 to-canvas pointer-events-none" />
        <MarketingNav />
        <div className="relative z-10 min-h-[calc(100svh-120px)] flex flex-col items-center pt-[clamp(6rem,15svh,9rem)] text-center">
          <div className="px-5 flex flex-col items-center">
            <h1 className="font-extrabold tracking-tight leading-[1.04] text-[clamp(2rem,min(4.4vw,7.5svh),5rem)] drop-shadow-[0_2px_12px_rgba(0,0,0,0.25)]">
              <span className="sr-only">Every trip, perfectly {HERO_WORDS.join(", ")}.</span>
              <span aria-hidden>Every trip, perfectly</span>
              <br />
              <RotatingWord words={HERO_WORDS} className="text-guide-active" />
            </h1>
            <p className="mt-[clamp(0.75rem,2svh,1.25rem)] max-w-[560px] text-[clamp(0.95rem,1.15vw,1.25rem)] leading-snug">
              Curated places to eat and explore, plus flights, stays and your itinerary, all in one place.
            </p>
            <Link
              href={JOIN}
              className="mt-[clamp(1rem,3.5svh,2rem)] inline-flex items-center justify-center h-11 lg:h-[54px] px-8 lg:px-11 rounded-full bg-guide-active text-guide-bg text-[16px] lg:text-[18px] shadow-sm hover:bg-[#dcdd8f] transition-colors"
            >
              Join for free
            </Link>
          </div>
          {/* Curated places drifting across, halfway between the button and the next section */}
          <div className="flex-1 w-full flex items-center py-[clamp(1rem,3svh,2rem)]">
            <div className="w-full">
              <HeroCarousel />
            </div>
          </div>
        </div>
      </section>

      {/* Features: each with a short looping clip of the real screen */}
      <main id="features" className="px-5 md:px-10 lg:px-[6%] pt-12 md:pt-14 pb-20 md:pb-28 space-y-24 md:space-y-36 max-w-[1400px] mx-auto">
        <header className="text-center max-w-[720px] mx-auto">
          <p className="text-[13px] uppercase tracking-[0.14em] text-ink-muted">How it works</p>
          <h2 className="mt-3 font-serif text-[clamp(2rem,4vw,3.4rem)] leading-[1.08]">
            Everything for the trip,{" "}
            <span className="relative isolate inline-block whitespace-nowrap">
              in one place
              <ScribbleRing className="pointer-events-none absolute -z-[1] left-[-16%] top-[-6%] w-[132%] h-[135%] text-guide-active" />
            </span>
            .
          </h2>
        </header>

        {FEATURES.map((f, i) => (
          <section key={f.id} id={f.id} className="grid gap-8 md:gap-14 lg:gap-20 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] items-center">
            <div className={i % 2 ? "md:order-2" : ""}>
              <p className="text-[13px] uppercase tracking-[0.14em] text-ink-muted">{f.eyebrow}</p>
              <h3 className="mt-3 font-serif text-[clamp(1.75rem,3vw,2.6rem)] leading-[1.1]">{f.title}</h3>
              <p className="mt-4 text-[16px] md:text-[17px] leading-relaxed text-ink/80 max-w-[520px]">{f.body}</p>
              <ul className="mt-6 space-y-2.5 text-[15px]">
                {f.points.map((p) => (
                  <li key={p} className="flex items-center gap-3">
                    <ScribbleBullet className="size-3.5 shrink-0" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <div className={i % 2 ? "md:order-1" : ""}>
              {/* The clip sits on a soft panel, like a framed screen */}
              <div className="rounded-[28px] bg-[#d9d4bd] p-3 sm:p-5 md:p-6 shadow-[0_30px_80px_-30px_rgba(21,31,21,0.45)]">
                <f.Clip />
              </div>
            </div>
          </section>
        ))}
      </main>

      {/* Closing call to action, in the City Guides green */}
      <section className="bg-guide-bg text-guide-ink px-5 py-24 md:py-32 text-center">
        <h2 className="font-serif text-[clamp(2.2rem,5vw,4rem)] leading-[1.05]">Where to next?</h2>
        <p className="mt-4 text-[16px] md:text-[18px] text-guide-ink/80">Free to use. Start planning your next trip in a minute.</p>
        <Link
          href={JOIN}
          className="mt-9 inline-flex items-center justify-center h-12 lg:h-[54px] px-8 lg:px-11 rounded-full bg-guide-active text-guide-bg text-[16px] lg:text-[18px] hover:bg-[#dcdd8f] transition-colors"
        >
          Join for free
        </Link>
      </section>
    </div>
  );
}
