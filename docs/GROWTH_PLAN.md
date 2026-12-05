# Growth Plan — pricing, feasibility, projections and organic growth

*December 2026. Figures in US$. Every projection comes from `scripts/growth-model.mjs`; change its
assumptions and re-run (`node scripts/growth-model.mjs`, or `… base` for a month-by-month table).*

## 1. The short answer

- **Keep the trip planner free and charge for the city guides.** The planner (flights, stays,
  itinerary, map, sharing) is how people find you and come back. The guides are what nobody else
  offers in this form. Charge for the depth of the guides, not for access to the app.
- **Sell two things: a $9.99 Trip Pass (30 days) and a $39.99/year membership.** People travel one to
  three times a year. A monthly plan gets cancelled the week they get home. A one-off pass sold
  at the moment of need, with an annual plan for frequent travellers, matches how people buy travel.
- **It is feasible, but in the base case it's a lean, profitable niche business, not a rocket.**
  The base case reaches about **$250k annual run-rate and turns profitable before salaries around
  month 30**, needing about **$105k** of cumulative spend first. The ambitious case reaches about
  **$1.6M run-rate in year 3**. The gap between them comes down to two numbers you'll know within
  six months of launch: **how many signups pay (3% vs 7%)** and **how fast signups grow without paid
  ads**.
- **Grow through the guides themselves.** Make guide pages public and indexable, turn every shared
  itinerary into an advert, and recruit local curators who bring their own audiences.

## 2. Where the product starts from

From the codebase today:

| Strength | Gap to close before charging |
|---|---|
| Polished planner: flights + stays search, price tracking, drag-and-drop itinerary, map | No payments, entitlements or paywall yet |
| Curated guides with photos, write-ups, Google reviews, embedded TikTok/Instagram posts | Only 3 cities (New York, Vienna, Melbourne), with guide data in code files |
| Trip assistant (Claude) that recommends curated picks first | Guides live behind the app; nothing is visible to Google |
| Read-only share links and email invites | Supabase row-level security is open ("no auth yet" in README); must be locked down before paid accounts |
| Skyscanner affiliate links wired up | Every search is live with no caching: a cost problem once free users scale (see §4) |

The guide format (one curator's picks, photo-led, with social posts) is the product's moat. The
planner is the habit. The plan below protects that split.

## 3. Pricing

### What's free and what's paid

| | **Free** | **Trip Pass** — $9.99 / 30 days | **Member** — $39.99 / year |
|---|---|---|---|
| Trip planner, flights & stays search, itinerary, map | ✓ | ✓ | ✓ |
| Share links and invites to travel companions | ✓ | ✓ | ✓ |
| Price tracking on saved flights & stays | ✓ (manual refresh) | ✓ auto | ✓ auto + price-drop emails |
| City guides | **Top 5 picks per section in every city** (public, indexable) | **Every guide, in full** | **Every guide, in full** |
| Full curator write-ups, social posts, "add to trip" from guide | Preview | ✓ | ✓ |
| Trip assistant | 5 messages per trip | Unlimited | Unlimited |
| Offline guide maps / export itinerary to PDF & calendar | — | ✓ | ✓ |
| New cities as they launch, early access | — | — | ✓ |

Why this split:

1. **Free stays useful.** If the free plan is crippled, nobody shares it, and sharing is your
   cheapest growth channel.
2. **The paywall appears when intent is highest.** Someone who has created a trip to Vienna for
   15 March and opens the Vienna guide is the warmest buyer you'll ever get. Show the full guide
   behind a soft wall *inside their trip*: "Unlock all 120 Vienna picks for your trip — $9.99".
3. **Top 5 free per section** gives Google and social shares something to index and proves the
   quality, while the full list (often 15–30 per section) is clearly worth paying for.

### Why a pass plus an annual plan, and no monthly plan

- **Travel is episodic.** A monthly subscription is bought before a trip and cancelled after it,
  which turns your churn chart into a sawtooth and trains people to cancel.
- **Comparable prices anchor at ~$40 a year:** Wanderlog Pro $39.99/yr, Lonely Planet Guides app
  $39.99/yr, Places (curated guides) $39.99, and per-city guides at $4–15 (Spotted by Locals,
  LUXE). Pricing at $39.99 puts you in a known bracket; you don't need to explain it.
- **The pass upsells into annual:** "You paid $9.99 for this trip. Upgrade to a year for $30 more."
  Credit the pass in full if they upgrade within 30 days.
- Optional later: a **per-city lifetime unlock at $4.99** for people who only want one city. Test it
  after launch; don't launch with three options.

### Practical pricing rules

- **Sell on the web first (Stripe), not in app stores.** Apple/Google take 15–30%; Stripe plus VAT/GST
  leaves you ~85%. When you ship native apps, keep web checkout as the main path.
- **Localise prices, don't convert them:** A$59, £34.99, €39.99 a year; A$14.99 / £8.99 / €9.99 pass.
- **Founding-member offer** for the first 1,000 buyers: $29/year locked for life. It rewards early
  users, creates urgency at launch and gives you testimonials.
- **Gift passes** ("give a friend their next trip") work well at Christmas and for honeymoons.
- Run a **7-day free trial on annual only**, and send a reminder email 2 days before it charges.
  Trials help conversion, and the reminder cuts refunds and chargebacks.

## 4. Is it feasible to scale?

### Unit economics

| Item | Estimate | Note |
|---|---|---|
| Revenue per annual member | ~$34/yr net | $39.99 less fees and VAT/GST |
| Revenue per Trip Pass | ~$8.50 net | |
| Trip assistant cost | ~$0.25 per paying user per month | Sonnet at low effort, two calls per message, logged per call already |
| Search, maps, hosting | ~$0.04 per active user per month | **Only with caching.** Today an "all airports" London search costs 6 credits and every planner open re-prices every saved item |
| Skyscanner flight commission | ~$0.20–0.45 per booking | Too small to fund free flight search on its own |
| A new city guide | ~$2,500 | Local curator fee, photo picks, editing, fact-checking; then ~$600/yr to keep fresh |

What this tells you:

1. **Gross margins on subscriptions are high (>85%).** The variable cost per payer is small.
2. **Content is the real cost and the real moat.** Each city costs ~$2,500 up front and needs enough
   paying travellers to earn that back. Big tourist cities (London, Paris, Tokyo, NYC, Rome,
   Barcelona, Lisbon) pay back fast; small cities may never pay back.
3. **Free flight search at scale will lose money unless you cache it.** Skyscanner pays cents per
   booking. Cache search results for 15–30 minutes, re-price saved items at most once a day for
   free users, and limit "all airports" fan-out for free users.
4. **Change the affiliate mix toward stays and activities.** Hotel affiliates (Booking.com, Expedia,
   Stay22) pay around 4% of booking value, and tours (GetYourGuide, Viator) about 8%. Both are far
   better than flights. Your guides' "things to do" are a natural place for bookable tours.

### What has to be true

| Assumption | Threshold for "works" | How you'll know |
|---|---|---|
| Signups who pay | ≥ 4% within 30 days | Stripe + analytics by month 3 |
| Annual renewal | ≥ 40% | Only measurable at month 12; watch guide usage outside trips as an early signal |
| Organic signup growth | ≥ 10% month-on-month in year 1 | Weekly signups |
| Cost per city | ≤ $2,500 and payback < 12 months | Revenue from users whose trip is in that city |

### Risks, honestly

- **The free alternatives are good.** Google Maps lists, Eater, The Infatuation, TikTok, Reddit and
  general AI chat cover the same need for free. Your answer is *a trusted curator's picks, in your
  trip, on your map, with your dates*. The guides must be visibly better than what someone can
  scrape together in 20 minutes.
- **Paid travel content has a rough history.** Culture Trip and print guidebooks show it is hard
  to make large. The difference here is that the guide lives inside the tool where the trip is
  planned, and you can monetise the booking as well as the content.
- **Supply-chain risk:** flight data via SearchApi and photos/reviews via Google Places. Google's
  Places terms limit caching and display; check them before putting Places content behind a
  paywall, and lean on your own photos and write-ups over time.
- **Seasonality:** expect revenue peaks in January (planning season) and before summer, and slow
  Novembers. Plan cash around it.

**Verdict:** Yes, with a caveat. The economics work if conversion is ≥ 4–5% and you control content
cost. The base case gives a profitable small company in about three years. Venture scale needs the
ambitious numbers *plus* a second engine, such as a curator marketplace or B2B guides for hotels and
travel agents (§7).

## 5. Projections

Three scenarios over 36 months from launch. All are organic; none assumes paid ads.
Revenue is recognised monthly, and annual plans count as one-twelfth each month.

### Assumptions

| | Conservative | **Base** | Ambitious |
|---|---|---|---|
| Signups in month 1 | 300 | **600** | 1,000 |
| Month-on-month signup growth (tapers over 3 yrs) | 10% → 2% | **15% → 4%** | 20% → 6% |
| Signups who pay in month 1 | 3% | **5%** | 7% |
| Active free users who pay in a later month | 0.2% | **0.3%** | 0.4% |
| Of new payers, share choosing annual | 35% | **45%** | 50% |
| Annual renewal | 35% | **45%** | 55% |
| Pass buyers who buy again within a year | 25% | **35%** | 45% |
| Affiliate revenue per active user per month | $0.05 | **$0.10** | $0.15 |
| Cities live: month 3 / 12 / 24 / 36 | 8 / 15 / 25 / 35 | **10 / 25 / 50 / 80** | 10 / 30 / 70 / 120 |

Costs: $2,500 per new city, $50/month per city to keep it current, $0.04 per active user, $0.25 per
paying user, and $400–1,500/month fixed (tools, hosting, legal, accounting). **Salaries are not
included.** The margin is what's left to pay the team.

### Results

**Base case**

| Month | Cumulative signups | Monthly active users | Annual members | Passes sold / month | Cities | Revenue / month | Costs / month | Margin / month |
|---|---|---|---|---|---|---|---|---|
| 6 | 5,152 | 2,425 | 125 | 37 | 15 | $909 | $6,287 | –$5,378 |
| 12 | 15,878 | 5,609 | 401 | 79 | 25 | $2,366 | $6,994 | –$4,629 |
| 18 | 36,081 | 11,144 | 868 | 149 | 38 | $4,837 | $11,000 | –$6,163 |
| 24 | 70,449 | 19,770 | 1,650 | 252 | 50 | $8,795 | $9,666 | –$872 |
| 30 | 123,162 | 31,709 | 2,794 | 386 | 65 | $14,366 | $11,814 | $2,552 |
| 36 | 195,925 | 46,284 | 4,303 | 535 | 80 | $21,359 | $13,561 | $7,798 |

**By year, all scenarios**

| | Conservative | **Base** | Ambitious |
|---|---|---|---|
| Year 1 revenue | $2.9k | **$13.4k** | $41k |
| Year 2 revenue | $9.7k | **$64k** | $279k |
| Year 3 revenue | $20k | **$182k** | $1.06M |
| Annual run-rate at month 36 | $26k | **$256k** | $1.65M |
| Margin before salaries turns positive for good | not within 3 yrs | **month 30** | month 15 |
| Most cash needed before salaries | $125k+ (keeps growing) | **$105k** | $51k |
| Revenue mix (year 3): annual / pass / affiliate | 52 / 27 / 21% | **56 / 22 / 22%** | 56 / 21 / 23% |

### How to read this

- **In the first 12 months, revenue won't pay for content.** Plan to spend ~$60–90k (savings,
  grants, a small angel round or a part-time job) before salaries. Most of that is city guides,
  and you can reduce it (see the levers below).
- **The conservative case is a stop signal, not a plan.** If at month 6 you're near 3% conversion
  and growth is under 10%, stop adding cities and fix the product or positioning before spending more.
- **The biggest levers, in order:** signup growth (compounding), paid conversion, then annual
  renewal. Price is a smaller lever than all three.

### Levers that change the picture

- **Pay curators a revenue share instead of a flat fee.** For example, a $500 advance plus 20% of
  pass and annual revenue attributed to their city. That cuts up-front content spend by ~75% and
  gives curators a reason to promote their own guide. This is probably the single most important
  structural decision in the plan.
- **Launch cities in order of demand.** Use your own data (trip destinations users create) to pick
  the next city. Never build a guide nobody has a trip to.
- **Hotel and tour affiliates** could plausibly double affiliate revenue per user against the
  flights-only baseline.

## 6. Growing organically

The product already has three growth loops built in. The job is to make them work.

### Loop 1 — Guides that Google and social can see (acquisition)

- **Public guide pages at `/guides/vienna/dinner` etc.**, server-rendered with the top 5 picks,
  photos, neighbourhoods and a clear "See all 24 dinner picks + plan your trip" call to action.
  People search "best restaurants in Vienna" and "Vienna itinerary" every day.
- **One page per place** (`/guides/vienna/place/figlmueller`) with the curator's take. This is
  long-tail search and it grows with every city.
- **Itinerary templates per city:** "3 days in Vienna, planned by [curator]", one click to copy into
  your own trip. These rank well and convert well because they're already a trip.
- Add structured data (schema.org `Restaurant`, `TouristAttraction`, `ItemList`) and a sitemap.

### Loop 2 — Shared trips (viral)

- Every trip has a share link and email invites already. Make the shared page sell:
  a light "Planned with wheretonext — plan your own trip free" footer, and when the invitee opens a
  curated place, show the preview with "Unlock the full guide".
- **Group trips are the strongest moment.** One person plans and four people see the plan. Add
  "Join this trip" (editable access) so invitees create accounts.
- **Referral:** give a free Trip Pass when someone you invite buys anything. Travel has a natural
  "who are you going with?" step, so prompt for it right after trip creation.

### Loop 3 — Curators who bring audiences (content + distribution)

- Recruit **local creators with 5k–100k followers** in each launch city: food TikTokers, Instagram
  city accounts, Substack writers. They write the guide, get a revenue share and a personal discount
  link, and post about it. The product already embeds their TikTok/Instagram posts in place views,
  which flatters them and gives them a reason to share.
- Name the curator on every guide ("Vienna by Lena Huber"). People trust people more than brands,
  and it makes guides feel like a magazine, not a directory.
- In time this becomes a **curator marketplace**: anyone applies, you edit and approve. This is how
  content scales beyond what you can commission yourself.

### Launch sequence

| When | Do this |
|---|---|
| **Months 0–2: private beta** | Lock down Supabase RLS and auth. Add Stripe, entitlements, paywall, analytics (PostHog or similar), search caching. Get 7 more cities to 10 total, picking the destinations of 100 beta users' real trips. Invite friends, travel groups and Reddit/Discord communities. Measure: % who make a trip, % who open a guide, % who would pay. |
| **Month 3: public launch** | Founding-member offer ($29/yr for life, first 1,000). Product Hunt, Hacker News "Show HN", r/travel and city subreddits (helpful posts, not spam). Each curator posts on launch day. Public SEO guide pages go live. |
| **Months 3–6: find the channel** | Publish 2–3 short videos a week from the guides (a "5 dinners in Vienna under €30" format works on TikTok, Reels and Shorts). Start a weekly email: one city, five places, one itinerary. Test the paywall copy and placement every two weeks. |
| **Months 6–12: double down** | Put effort into whichever channel drove the most *paid* signups. Add cities by demand. Launch gift passes before Christmas. Seek partnerships: travel bloggers, honeymoon registries, university travel societies, co-working/remote-work communities. |
| **Year 2** | Native app (keep web checkout primary). Curator marketplace. Hotel and tour affiliate integrations. Evaluate paid acquisition only once you know payback per channel. |

### Weekly metrics

1. New signups, and what share came from search, shares, curators and social.
2. **Activation:** % of signups who create a trip *and* open a guide within 7 days (aim for 40%+).
3. **Paid conversion** within 30 days of signup (aim for 5%), split by pass vs annual.
4. Pass → annual upgrades.
5. Guide revenue per city vs that city's content cost (payback).
6. Invites sent per trip, and % of invitees who sign up (aim for 25%+).
7. Search/assistant cost per active user (keep under $0.05).

### Decision gates

- **Month 6:** conversion < 3% *and* growth < 10%/month → stop adding cities; run user interviews and
  rework positioning or the paywall before spending more.
- **Month 12:** conversion ≥ 5% and growth ≥ 12%/month → you're in or above the base case; raise a
  small round or hire an editor to speed up cities.
- **Month 15–18:** first annual renewals. Under 35% means the annual plan is behaving like a pass:
  lean into passes and per-city unlocks instead.

## 7. Beyond the base case — second engines

If the core works, these are the paths to a much bigger company:

- **Curator marketplace** (above): the content cost becomes revenue share, and the city count can
  grow faster than the team.
- **B2B guides:** boutique hotels, Airbnb hosts and travel agents pay to give guests your guide for
  their city, white-labelled or co-branded, at $20–100/month per property. This is high-margin and
  recurring, without the seasonality.
- **Bookings inside the itinerary:** restaurant reservations, tours and transfers booked from a
  guide card earn a commission on each.

## 8. Build list to support this plan

In rough order:

1. Auth and row-level security locked down per user (prerequisite for taking money).
2. Stripe Checkout + billing portal; an `entitlements` table (plan, expires_at); webhook handling.
3. Paywall in guides (top 5 free per section), the in-trip unlock prompt, assistant message limits.
4. Product analytics with the funnel above, plus signup source / UTM capture.
5. Search caching (15–30 min) and daily re-pricing for free users.
6. Public, server-rendered, indexable guide and place pages; sitemap; structured data.
7. Move guides from code files into the database with a curator editor, building on the existing
   admin and `?curate=1` tools.
8. Referral credits and "join this trip" editable invites.
9. Hotel (Booking/Expedia/Stay22) and tour (GetYourGuide/Viator) affiliate links.

## Sources for benchmarks

- Wanderlog Pro pricing: [Recurdash](https://recurdash.com/subscription-pricing/wanderlog), [MonkeyTravel](https://monkeytravel.app/blog/wanderlog-alternative-2026)
- Curated guide app pricing (Lonely Planet, Places, Spotted by Locals, LUXE): [Wanderlog blog](https://wanderlog.com/blog/?p=725), [Places on the App Store](https://apps.apple.com/us/app/places-curated-travel-guide/id6446208302), [Spotted by Locals](https://apps.apple.com/app/apple-store/id470967003), [LUXE City Guides](https://apps.apple.com/us/app/-/id966722476)
- Subscription benchmarks (hard paywall vs freemium, travel category difficulty): [RevenueCat State of Subscription Apps 2026](https://www.revenuecat.com/state-of-subscription-apps-2026/), [9to5Mac summary](https://9to5mac.com/2026/03/04/new-report-looks-into-the-sustainability-of-the-subscription-app-market-for-2026/)
- Skyscanner affiliate payouts: [Skyscanner — how to work with us](https://skyscanner.com/tips-and-inspiration/how-to-work-with-skyscanner), [Travelpayouts](https://www.travelpayouts.com/blog/skyscanner-flight-affiliate-program/amp/)
- Travel affiliate rates (hotels, tours): [impact.com travel affiliate programs](https://impact.com/affiliate/travel-affiliate-programs/)
