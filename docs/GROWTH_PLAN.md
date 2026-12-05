# Growth Plan — pricing, feasibility, projections and organic growth

*December 2026. Figures in US$. Every projection comes from `scripts/growth-model.mjs`; change its
assumptions and re-run (`node scripts/growth-model.mjs`, or `… base` for a month-by-month table).*

**How this business runs:** founder-led and organic. You write every city guide yourself, from your
own trips and research on Instagram, and you make the social content. No salaries, no
curator fees, no paid ads. The only cash costs are the running costs of the app. The real budget is
**your time**, so the plan counts hours alongside dollars.

## 1. The short answer

- **Keep the trip planner free and charge for the city guides.** The planner (flights, stays,
  itinerary, map, sharing) is how people find you and come back. The guides are your taste and
  your work, and that's what people pay for.
- **Sell two things: a $9.99 Trip Pass (30 days) and a $39.99/year membership.** People travel one to
  three times a year. A monthly plan gets cancelled the week they get home.
- **With no overheads, it's profitable almost from the first month.** Running costs are about
  $150/month at the start and grow with usage, so every sale after that is your income. The question
  isn't "will it run out of money" but **"how much will it pay me, and how many hours does it take?"**
- **Base case:** about **$8k of profit in year 1, $54k in year 2 and $173k in year 3** (≈$300k annual
  run-rate by month 36), for **25–45 hours a week**. Year 1 is a side project; year 2 is a modest
  salary; year 3 is a good one.
- **The limits are your writing pace and support load, not cash.** In the ambitious case, by
  year 3 support alone would take more hours than a person has. At that point you either automate
  it or pay someone by the hour, even without hiring staff.
- **Grow through the guides themselves:** every guide you write is also a month of social posts, a
  set of Google-indexable pages and a newsletter issue.

## 2. Where the product starts from

| Strength | Gap to close before charging |
|---|---|
| Polished planner: flights + stays search, price tracking, drag-and-drop itinerary, map | No payments, entitlements or paywall yet |
| Curated guides with photos, write-ups, Google reviews, embedded TikTok/Instagram posts | Only 3 cities (New York, Vienna, Melbourne), with guide data in code files |
| Trip assistant (Claude) that recommends curated picks first | Guides live behind the app; nothing is visible to Google |
| Read-only share links and email invites | Supabase row-level security is open ("no auth yet" in README); must be locked down before paid accounts |
| Skyscanner affiliate links wired up | Every search is live with no caching: a cost problem once free users scale (see §4) |

## 3. Pricing

### What's free and what's paid

| | **Free** | **Trip Pass** — $9.99 / 30 days | **Member** — $39.99 / year |
|---|---|---|---|
| Trip planner, flights & stays search, itinerary, map | ✓ | ✓ | ✓ |
| Share links and invites to travel companions | ✓ | ✓ | ✓ |
| Price tracking on saved flights & stays | ✓ (manual refresh) | ✓ auto | ✓ auto + price-drop emails |
| City guides | **Top 5 picks per section in every city** (public, indexable) | **Every guide, in full** | **Every guide, in full** |
| Full write-ups, social posts, "add to trip" from guide | Preview | ✓ | ✓ |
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
   quality, while the full list is clearly worth paying for.

### Why a pass plus an annual plan, and no monthly plan

- **Travel is episodic.** A monthly subscription is bought before a trip and cancelled after it.
- **Comparable prices anchor at ~$40 a year:** Wanderlog Pro $39.99/yr, Lonely Planet Guides app
  $39.99/yr, Places (curated guides) $39.99, and per-city guides at $4–15 (Spotted by Locals,
  LUXE).
- **The pass upsells into annual:** "You paid $9.99 for this trip. Upgrade to a year for $30 more."
  Credit the pass in full if they upgrade within 30 days.
- Optional later: a **per-city lifetime unlock at $4.99**. Test it after launch; don't launch with
  three options.

### Practical pricing rules

- **Sell on the web first (Stripe), not in app stores.** Apple/Google take 15–30%; Stripe plus VAT/GST
  leaves you ~85%.
- **Let a merchant of record handle tax** (Paddle or Lemon Squeezy, or Stripe Tax). Selling digital
  products to consumers in many countries means collecting VAT/GST in each one. A merchant of record
  does that for you for about 5% of each sale, the cheapest way to avoid paying an accountant.
- **Localise prices, don't convert them:** A$59, £34.99, €39.99 a year; A$14.99 / £8.99 / €9.99 pass.
- **Founding-member offer** for the first 1,000 buyers: $29/year locked for life.
- **Gift passes** ("give a friend their next trip") work well at Christmas and for honeymoons.
- **7-day free trial on annual only**, with a reminder email 2 days before it charges.

## 4. Is it feasible?

### What it costs to run

| Item | Estimate | Note |
|---|---|---|
| Fixed running costs | ~$150/mo in year 1 → ~$500/mo in year 3 | Hosting and database plans, domain, email, flight/hotel search plan, analytics (free tier). Plans step up with usage |
| Search, maps, hosting per user | ~$0.04 per active user per month | **Only with caching.** Today an "all airports" London search costs 6 credits and every planner open re-prices every saved item |
| Trip assistant | ~$0.25 per paying user per month | Sonnet at low effort; already logged per call on the admin page |
| City guides | **$0 cash, ~25 hours each** | Your research, picks, photos and write-ups, plus ~1 hour a month per city to keep it current |
| Social content | **$0 cash, ~8 hours a week** | 2–3 short videos a week, made from the guides you're already writing |
| One-off setup | ~$300–1,000 | Company registration, domain, privacy policy and terms |

What this tells you:

1. **The business can't really lose money.** Costs grow only when users grow, and paying users
   cover them many times over. Year 3 base-case costs are ~16% of revenue.
2. **Your time is the scarce resource.** At ~25 hours a city, a guide every two weeks plus socials and
   product work is roughly a 25–35 hour week. Plan the content calendar around that, not around
   revenue.
3. **Free flight search at scale needs caching.** Skyscanner pays only ~$0.20–0.45 per booking. Cache
   searches for 15–30 minutes, re-price saved items at most daily for free users, and limit
   "all airports" fan-out on the free plan.
4. **Add hotel and tour affiliate links.** Hotels (Booking.com, Expedia, Stay22) pay ~4% of the booking
   and tours (GetYourGuide, Viator) ~8%, both far better than flights. The guides' "things to do" are a
   natural home for bookable tours. This is extra income for no extra hours.

### Writing guides from your trips and Instagram: what to watch

- **Lead with cities you've been to, and say so.** A "Tried it" mark on places you've personally been
  (versus "On my list" for researched picks) is a trust signal no AI list or directory can copy, and
  it's exactly what people will pay for. Researched-only guides are fine, but mark them.
- **Use Instagram for research and embeds, not for photos.** Embedding posts through Instagram's or
  TikTok's own embed (as the place view does now) credits the creator and is permitted. Downloading
  and reposting their photos isn't. Over time, swap in your own photos where you can.
- **Check Google Places terms before putting Google photos and reviews behind the paywall.** The
  terms limit caching and how the content is shown. Your own write-ups and photos are the safest
  thing to charge for.
- **Pick cities by demand, not just by where you've been.** Look at the destinations users create
  trips for, and write those guides next. Never write a guide nobody has a trip to.

### What has to be true

| Assumption | Threshold for "works" | How you'll know |
|---|---|---|
| Paid conversion of signups whose trip has a guide | ≥ 5% within 30 days | Stripe + analytics by month 3 |
| Annual renewal | ≥ 40% | Only measurable at month 12; watch guide use outside trips as an early signal |
| Organic signup growth | ≥ 10% month-on-month in year 1 | Weekly signups |
| Your pace | ~1 new city every 2–3 weeks, sustained | Your content calendar |

### Risks, honestly

- **Free alternatives are good.** Google Maps lists, Eater, The Infatuation, TikTok, Reddit and
  general AI chat cover the same need for free. Your answer is *one person's trusted picks, in your
  trip, on your map, with your dates*. Your personal taste and voice are the product, so put them
  front and centre.
- **Key-person risk.** It's all you. Guides go stale if you stop updating them, and a break of two months
  slows growth. Batch content (a city's guide and its month of social posts in one go) to build a
  buffer.
- **Support load grows with paying users** (about 1 hour a week per 500). Ship a self-serve billing
  portal and a good FAQ from day one, and add a Claude-drafted reply inbox before you reach a few
  thousand payers.
- **Seasonality:** revenue peaks in January (planning season) and before summer; Novembers are slow.

**Verdict:** Yes. With no overheads, the downside is your time, not your money. In the base case it
becomes a full-time income in year 2–3. Growing past that without staff means automating
support and possibly opening guides to other curators (§7). Those are choices to make at that point;
you don't need them now.

## 5. Projections

Three scenarios over 36 months from launch, all organic. Revenue is recognised monthly, and annual
plans count as one-twelfth each month. **Profit = revenue minus running costs = your income**,
before tax.

### Assumptions

| | Conservative | **Base** | Ambitious |
|---|---|---|---|
| Signups in month 1 | 300 | **600** | 1,000 |
| Month-on-month signup growth (tapers over 3 yrs) | 10% → 2% | **15% → 4%** | 20% → 6% |
| Signups with a guide for their trip who pay in month 1 | 5% | **7%** | 9% |
| …and who pay in a later month (per month, while active) | 0.3% | **0.4%** | 0.5% |
| Of new payers, share choosing annual | 35% | **45%** | 50% |
| Annual renewal | 35% | **45%** | 55% |
| Pass buyers who buy again within a year | 25% | **35%** | 45% |
| Affiliate revenue per active user per month | $0.05 | **$0.10** | $0.15 |
| Cities live: month 3 / 12 / 24 / 36 (your pace) | 6 / 12 / 20 / 28 | **8 / 20 / 35 / 50** | 10 / 25 / 45 / 65 |

**Coverage:** only people whose trip is to a city with a guide can buy. Many signups come from a
guide's own post or page, so they're already going there, so the model assumes at least 40% are
covered, rising as you cover more of the big tourist cities. In the base case that's ~53% at
launch, 72% at month 12, 85% at month 24 and 92% at month 36. **Each new city is worth more than the
one before only until the big destinations are covered**; after ~40 cities, more cities matter less
than more users.

**Hours:** 25 hours per new city, 1 hour a month per live city to keep it current, 8 hours a week on social
content, 8 on product and support, plus about 1 hour a week per 500 paying users.

### Results

**Base case**

| Month | Cumulative signups | Monthly active users | Annual members | Passes sold / month | Cities | Hours / week | Revenue / month | Costs / month | **Profit / month** |
|---|---|---|---|---|---|---|---|---|---|
| 3 | 2,075 | 1,376 | 34 | 17 | 8 | 29 | $382 | $218 | **$164** |
| 6 | 5,152 | 2,425 | 97 | 31 | 12 | 25 | $782 | $279 | **$503** |
| 12 | 15,878 | 5,609 | 357 | 78 | 20 | 27 | $2,234 | $483 | **$1,751** |
| 18 | 36,081 | 11,144 | 871 | 161 | 28 | 36 | $4,951 | $1,004 | **$3,947** |
| 24 | 70,449 | 19,770 | 1,795 | 293 | 35 | 34 | $9,550 | $1,613 | **$7,937** |
| 30 | 123,162 | 31,709 | 3,225 | 468 | 43 | 45 | $16,285 | $2,692 | **$13,593** |
| 36 | 195,925 | 46,284 | 5,181 | 671 | 50 | 45 | $25,005 | $3,814 | **$21,190** |

**By year, all scenarios**

| | Conservative | **Base** | Ambitious |
|---|---|---|---|
| Year 1 revenue → **profit** | $2.7k → **$0.3k** | $12.0k → **$8.3k** | $36k → **$30k** |
| Year 2 revenue → **profit** | $10.2k → **$4.5k** | $66.9k → **$53.9k** | $287k → **$251k** |
| Year 3 revenue → **profit** | $23.2k → **$12.6k** | $207k → **$173k** | $1.19M → **$1.05M** |
| Annual run-rate at month 36 | $30k | **$300k** | $1.89M |
| Profitable every month from | month 7 | **month 2** | month 1 |
| Cash out of pocket (excl. one-off setup) | ~$300 | **~$0** | $0 |
| Your hours a week (average → month 36) | 24 → 29 | **34 → 45** | 53 → 116 ⚠ |
| Revenue mix (year 3): annual / pass / affiliate | 53 / 29 / 18% | **57 / 24 / 19%** | 57 / 23 / 20% |

### How to read this

- **Year 1 is a side project in every scenario.** Even the base case pays ~$700/month on average.
  Keep your current income for at least the first 12 months.
- **The conservative case doesn't lose money, but it doesn't pay you either:** ~$1k/month by year 3 for
  25+ hours a week. If you're tracking near it at month 6, change the product or positioning (§6,
  decision gates) rather than writing more guides.
- **The ambitious case breaks the "no staff" rule.** By month 30, support and upkeep for ~20k paying
  members exceed what one person can do. At that income ($80k+/month profit) automating support and
  paying a freelancer by the hour is an easy choice, but it's a choice you'll face.
- **The biggest levers, in order:** signup growth (compounding), paid conversion, then annual
  renewal. Price is a smaller lever than all three, and a new city matters less than you'd expect
  once the top ~30 destinations are covered.

## 6. Growing organically

You are the curator, so your personal brand is the marketing. The product already has three growth
loops built in; the job is to make them work.

### The content flywheel: one city, four outputs

Every guide you research is also:

1. **The guide** (paid in full, top 5 per section free).
2. **10–15 short videos:** "5 dinners in Vienna under €30", "the coffee shop I'd fly back for",
   "3 days in Vienna, planned". Every one ends with a link to the free guide preview.
3. **Public pages that rank on Google:** `/guides/vienna/dinner`, one page per place, and a copyable
   "3 days in Vienna" itinerary.
4. **One newsletter issue:** one city, five places, one itinerary.

Batch it: research a city, write the guide, film or cut its videos, and schedule them over the next
2–4 weeks. That's how ~25 hours per city plus 8 hours a week of social content stays sustainable.

### Loop 1 — Guides that Google and social can see (acquisition)

- **Public, server-rendered guide pages** with the top 5 picks, photos, neighbourhoods and a clear
  "See all 24 dinner picks + plan your trip" call to action. People search "best restaurants in
  Vienna" and "Vienna itinerary" every day.
- **One page per place** with your take. This is long-tail search that grows with every city.
- **Itinerary templates per city** ("3 days in Vienna"), one click to copy into your own trip.
- Structured data (schema.org `Restaurant`, `TouristAttraction`, `ItemList`) and a sitemap.

### Loop 2 — Shared trips (viral)

- Every trip already has share links and email invites. Make the shared page sell: a light
  "Planned with wheretonext — plan your own trip free" footer, and curated places open the preview
  with "Unlock the full guide".
- **Group trips are the strongest moment.** One person plans and four people see the plan. Add
  "Join this trip" (editable access) so invitees create accounts.
- **Referral:** a free Trip Pass when someone you invite buys anything. Prompt "who are you going
  with?" right after trip creation.

### Loop 3 — Other creators as affiliates (commission only)

- Offer local food and travel creators (5k–100k followers) **20–30% of every sale** made through their
  personal link. There's no up-front cost, so this fits "no overheads": you only pay out of money that
  has already come in.
- Feature their posts in your place views (the embeds already exist) and tag them. It flatters them
  and gives them a reason to share.
- Engage in their comments and collaborate on posts. Most of this is relationship-building, not
  spending.

### Launch sequence

| When | Do this |
|---|---|
| **Months 0–2: private beta** | Lock down Supabase RLS and auth. Add checkout (Stripe, or Paddle/Lemon Squeezy for tax), entitlements, the paywall, analytics (PostHog free tier) and search caching. Get to 8 cities: your 3, plus the destinations of 100 beta users' real trips that you've visited or can research well. Start posting now, so you launch with an audience. |
| **Month 3: public launch** | Founding-member offer ($29/yr for life, first 1,000). Product Hunt, Hacker News "Show HN", r/travel and city subreddits (helpful posts, not spam). Public SEO guide pages go live. |
| **Months 3–6: find the channel** | 2–3 videos a week from the guides; weekly newsletter. Test paywall copy and placement every two weeks. Recruit the first 10 creator affiliates. |
| **Months 6–12: double down** | Put your hours into whichever channel brings the most *paying* signups. A new city every 2–3 weeks, chosen by demand. Gift passes before Christmas. Approach communities for free cross-promotion: travel bloggers, honeymoon registries, university travel societies, remote-work groups. |
| **Year 2** | Native app (keep web checkout primary). Hotel and tour affiliate links. Automated support drafts before ~3,000 paying members. |

### Your weekly time budget (base case, year 1)

| Activity | Hours / week |
|---|---|
| City guides (one every ~2½ weeks, plus upkeep) | ~10–12 |
| Social content (from the guide you just wrote) | ~8 |
| Product fixes, features, support | ~8 |
| **Total** | **~27** |

### Weekly metrics

1. New signups, and what share came from search, shared trips, your socials and affiliates.
2. **Activation:** % of signups who create a trip *and* open a guide within 7 days (aim for 40%+).
3. **Paid conversion** within 30 days of signup (aim for 5%+ overall, 7%+ where there's a guide).
4. Pass → annual upgrades.
5. **Trips created to cities you haven't covered:** this is your guide-writing queue.
6. Invites sent per trip, and % of invitees who sign up (aim for 25%+).
7. Running cost per active user (keep under $0.05) and your hours that week.

### Decision gates

- **Month 6:** conversion < 3% *and* growth < 10%/month → stop writing new cities for a month; talk to
  20 users, rework the paywall or positioning, then resume.
- **Month 12:** in or above the base case → consider going part-time at your other work. Revenue
  will be ~$2k+/month and rising.
- **Month 15–18:** first annual renewals. Under 35% means the annual plan is behaving like a pass:
  lean into passes and per-city unlocks instead.
- **~3,000 paying members:** automate support before it eats your writing time.

## 7. Later options (not needed now)

If it outgrows one person's hours, these keep the "no overheads" spirit because they pay for
themselves out of revenue:

- **Guest curators on revenue share:** others write cities you can't, for a share of that city's sales.
  You edit and approve. Content grows faster than your hours.
- **B2B guides:** boutique hotels, Airbnb hosts and travel agents pay $20–100/month per property to
  give guests your guide for their city. Recurring and without seasonality.
- **Bookings inside the itinerary:** restaurant reservations, tours and transfers booked from a guide
  card earn a commission on each.

## 8. Build list to support this plan

In rough order:

1. Auth and row-level security locked down per user (prerequisite for taking money).
2. Checkout + billing portal (Stripe, or Paddle/Lemon Squeezy as merchant of record); an
   `entitlements` table (plan, expires_at); webhook handling.
3. Paywall in guides (top 5 free per section), the in-trip unlock prompt, assistant message limits.
4. Product analytics with the funnel above, plus signup source / UTM capture.
5. Search caching (15–30 min) and daily re-pricing for free users.
6. Public, server-rendered, indexable guide and place pages; sitemap; structured data.
7. Move guides from code files into the database with an editor, building on the existing admin and
   `?curate=1` tools, so writing a guide doesn't need a code change. This saves you hours per city.
8. "Tried it" / "On my list" marks on places.
9. Referral credits, creator affiliate links, and "join this trip" editable invites.
10. Hotel (Booking/Expedia/Stay22) and tour (GetYourGuide/Viator) affiliate links.

## Sources for benchmarks

- Wanderlog Pro pricing: [Recurdash](https://recurdash.com/subscription-pricing/wanderlog), [MonkeyTravel](https://monkeytravel.app/blog/wanderlog-alternative-2026)
- Curated guide app pricing (Lonely Planet, Places, Spotted by Locals, LUXE): [Wanderlog blog](https://wanderlog.com/blog/?p=725), [Places on the App Store](https://apps.apple.com/us/app/places-curated-travel-guide/id6446208302), [Spotted by Locals](https://apps.apple.com/app/apple-store/id470967003), [LUXE City Guides](https://apps.apple.com/us/app/-/id966722476)
- Subscription benchmarks (hard paywall vs freemium, travel category difficulty): [RevenueCat State of Subscription Apps 2026](https://www.revenuecat.com/state-of-subscription-apps-2026/), [9to5Mac summary](https://9to5mac.com/2026/03/04/new-report-looks-into-the-sustainability-of-the-subscription-app-market-for-2026/)
- Skyscanner affiliate payouts: [Skyscanner — how to work with us](https://skyscanner.com/tips-and-inspiration/how-to-work-with-skyscanner), [Travelpayouts](https://www.travelpayouts.com/blog/skyscanner-flight-affiliate-program/amp/)
- Travel affiliate rates (hotels, tours): [impact.com travel affiliate programs](https://impact.com/affiliate/travel-affiliate-programs/)
