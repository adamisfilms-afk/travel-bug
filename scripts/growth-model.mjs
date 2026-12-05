#!/usr/bin/env node
/**
 * Growth model for the subscription plan in docs/GROWTH_PLAN.md.
 *
 *   node scripts/growth-model.mjs            # summary for all three scenarios
 *   node scripts/growth-model.mjs base       # month-by-month table for one scenario
 *
 * Founder-led: you write every guide and make the social content yourself, with no salaries,
 * curator fees or paid ads. Cash costs are only the running costs of the app. The limit is your
 * time, so the model also reports the hours a week each scenario asks of you.
 *
 * Every number the plan quotes comes from the assumptions below. Change them and re-run.
 * Revenue is recognised monthly (an annual plan counts 1/12 a month), in US$,
 * after payment fees and sales tax / VAT (NET).
 */

const MONTHS = 36;
const NET = 0.85; // share of the sticker price kept after Stripe fees and VAT/GST

const PRICE = { annual: 39.99, pass: 9.99 };

const SCENARIOS = {
  conservative: {
    firstMonthSignups: 300,
    growthStart: 0.1, // month-on-month growth in new signups in month 1 …
    growthEnd: 0.02, // … tapering to this by month 36
    convertAtSignup: 0.05, // signups going somewhere WITH a guide who pay within their first month
    convertLaterPerMonth: 0.003, // active free users (with a guide for their trip) who pay in a later month
    annualShare: 0.35, // of new payers, share choosing annual (rest buy a Trip Pass)
    annualRenewal: 0.35,
    passRepeatPerYear: 0.25, // pass buyers who buy another pass within a year
    passUpgradeToAnnual: 0.1, // pass buyers who later move to annual
    affiliatePerMau: 0.05, // US$ commission per monthly active user per month
    cityPlan: [[0, 3], [3, 6], [12, 12], [24, 20], [36, 28]], // [month, cities live]: your writing pace
  },
  base: {
    firstMonthSignups: 600,
    growthStart: 0.15,
    growthEnd: 0.04,
    convertAtSignup: 0.07,
    convertLaterPerMonth: 0.004,
    annualShare: 0.45,
    annualRenewal: 0.45,
    passRepeatPerYear: 0.35,
    passUpgradeToAnnual: 0.15,
    affiliatePerMau: 0.1,
    cityPlan: [[0, 3], [3, 8], [12, 20], [24, 35], [36, 50]],
  },
  ambitious: {
    firstMonthSignups: 1000,
    growthStart: 0.2,
    growthEnd: 0.06,
    convertAtSignup: 0.09,
    convertLaterPerMonth: 0.005,
    annualShare: 0.5,
    annualRenewal: 0.55,
    passRepeatPerYear: 0.45,
    passUpgradeToAnnual: 0.2,
    affiliatePerMau: 0.15,
    cityPlan: [[0, 3], [3, 10], [12, 25], [24, 45], [36, 65]],
  },
};

/** Share of a month's signups still active k months later (travel apps are episodic). */
const activeAfter = (k) => (k === 0 ? 1 : 0.12 + 0.88 * Math.pow(0.5, k));

/** Cities with a published guide by month: straight lines between a scenario's waypoints [month, cities]. */
function citiesBy(plan, m) {
  for (let i = 1; i < plan.length; i++) {
    const [m0, c0] = plan[i - 1];
    const [m1, c1] = plan[i];
    if (m <= m1) return Math.round(c0 + ((c1 - c0) * (m - m0)) / (m1 - m0));
  }
  return plan[plan.length - 1][1];
}

/**
 * Share of signups whose trip is to a city with a guide. Many arrive from a guide's own post or
 * page (so already going there): a floor of 40%, rising as more of the world's big cities are covered.
 */
const coverage = (cities) => 0.4 + 0.6 * (1 - Math.exp(-cities / 25));

const COST = {
  newCity: 0, // you write the guides yourself: time, not cash
  refreshPerCityMonth: 0,
  perMau: 0.04, // flight/hotel search credits (with caching), maps, hosting, email
  perPayer: 0.25, // trip assistant (Claude) for paying users
  // Hosting + database plans, domain, email, search API plan, analytics free tier; plans step up with usage
  fixed: (m) => (m <= 12 ? 150 : m <= 24 ? 300 : 500),
};

/** Your hours a week: guides (new + keeping old ones fresh), social content, product and support. */
const HOURS = {
  perNewCity: 25, // research (own visits, Instagram, maps), picks, photos, write-ups
  perCityRefreshMonth: 1, // closures, new openings
  socialPerWeek: 8, // 2–3 short videos a week + posting
  productPerWeek: 8, // fixes, features, support emails
  supportPerPayerWeek: 0.002, // ~1 hour a week per 500 paying users
};

function run(s) {
  const rows = [];
  const signups = [];
  let annualCohorts = []; // { month, count } of annual subscribers who started or renewed that month
  let passPool = 0; // past pass buyers who may buy again or upgrade
  let cumSignups = 0;
  let cities = 3;

  for (let m = 1; m <= MONTHS; m++) {
    const g = s.growthStart + ((s.growthEnd - s.growthStart) * (m - 1)) / (MONTHS - 1);
    const n = m === 1 ? s.firstMonthSignups : signups[m - 2] * (1 + g);
    signups.push(n);
    cumSignups += n;

    const mau = signups.reduce((sum, c, i) => sum + c * activeAfter(m - 1 - i), 0);

    // Renewals: annual cohorts that started 12 months ago renew or leave
    const renewing = annualCohorts.filter((c) => m - c.month === 12).reduce((a, c) => a + c.count * s.annualRenewal, 0);
    annualCohorts = annualCohorts.filter((c) => m - c.month < 12);

    const annualActiveBefore = annualCohorts.reduce((a, c) => a + c.count, 0);
    const freeActive = Math.max(0, mau - annualActiveBefore);
    const cov = coverage(cities);
    const newPayers = cov * (n * s.convertAtSignup + (freeActive - n) * s.convertLaterPerMonth);

    const upgrades = passPool * (s.passUpgradeToAnnual / 12);
    const newAnnual = newPayers * s.annualShare + upgrades;
    const repeatPasses = passPool * (s.passRepeatPerYear / 12);
    const newPasses = newPayers * (1 - s.annualShare) + repeatPasses;
    passPool = passPool * (1 - 0.3 / 12) - upgrades + newPayers * (1 - s.annualShare);

    annualCohorts.push({ month: m, count: newAnnual + renewing });
    const annualSubs = annualCohorts.reduce((a, c) => a + c.count, 0);

    const subRevenue = annualSubs * (PRICE.annual / 12) * NET;
    const passRevenue = newPasses * PRICE.pass * NET;
    const affiliate = mau * s.affiliatePerMau;
    const revenue = subRevenue + passRevenue + affiliate;

    const target = citiesBy(s.cityPlan, m);
    const added = Math.max(0, target - cities);
    cities = Math.max(cities, target);
    const payersThisMonth = annualSubs + newPasses;
    const costs =
      added * COST.newCity + cities * COST.refreshPerCityMonth + mau * COST.perMau + payersThisMonth * COST.perPayer + COST.fixed(m);

    const hours =
      (added * HOURS.perNewCity) / 4.33 + cities * HOURS.perCityRefreshMonth / 4.33 + HOURS.socialPerWeek + HOURS.productPerWeek + payersThisMonth * HOURS.supportPerPayerWeek;

    rows.push({ m, signups: n, cumSignups, mau, annualSubs, passes: newPasses, cities, cov, hours, subRevenue, passRevenue, affiliate, revenue, costs, margin: revenue - costs });
  }
  return rows;
}

const fmt = (x) => Math.round(x).toLocaleString("en-US");
const usd = (x) => (x < 0 ? "-$" : "$") + fmt(Math.abs(x));

function summary() {
  for (const [name, s] of Object.entries(SCENARIOS)) {
    const r = run(s);
    console.log(`\n${name.toUpperCase()}`);
    console.log("Month | Signups (cum) | MAU | Annual subs | Passes/mo | Cities | Coverage | Hours/wk | Revenue/mo | Costs/mo | Profit/mo | ARR run-rate");
    for (const m of [3, 6, 12, 18, 24, 30, 36]) {
      const x = r[m - 1];
      console.log(
        [m, fmt(x.cumSignups), fmt(x.mau), fmt(x.annualSubs), fmt(x.passes), x.cities, Math.round(x.cov * 100) + "%", Math.round(x.hours), usd(x.revenue), usd(x.costs), usd(x.margin), usd(x.revenue * 12)].join(" | "),
      );
    }
    for (const [from, to] of [[1, 12], [13, 24], [25, 36]]) {
      const yr = r.slice(from - 1, to);
      const rev = yr.reduce((a, x) => a + x.revenue, 0);
      const cost = yr.reduce((a, x) => a + x.costs, 0);
      const mix = ["subRevenue", "passRevenue", "affiliate"].map((k) => Math.round((100 * yr.reduce((a, x) => a + x[k], 0)) / rev) + "%");
      console.log(`Year ${(to / 12) | 0}: revenue ${usd(rev)}, costs ${usd(cost)}, profit (your income) ${usd(rev - cost)} (annual/pass/affiliate ${mix.join("/")})`);
    }
    const breakEven = r.find((x, i) => x.margin > 0 && r.slice(i).every((y) => y.margin > 0));
    console.log(`Monthly profit turns (and stays) positive: month ${breakEven ? breakEven.m : "after 36"}`);
    const avgHours = r.reduce((a, x) => a + x.hours, 0) / r.length;
    console.log(`Average hours a week asked of you: ${Math.round(avgHours)}`);
    const trough = r.reduce((acc, x) => ({ cum: acc.cum + x.margin, min: Math.min(acc.min, acc.cum + x.margin) }), { cum: 0, min: 0 });
    console.log(`Most cash out of pocket before it pays for itself: ${usd(-trough.min)}`);
  }
}

const which = process.argv[2];
if (which && SCENARIOS[which]) {
  console.log("Month | Signups | MAU | Annual subs | Passes | Cities | Hours/wk | Subs rev | Pass rev | Affiliate | Revenue | Costs | Profit");
  for (const x of run(SCENARIOS[which])) {
    console.log([x.m, fmt(x.signups), fmt(x.mau), fmt(x.annualSubs), fmt(x.passes), x.cities, Math.round(x.hours), usd(x.subRevenue), usd(x.passRevenue), usd(x.affiliate), usd(x.revenue), usd(x.costs), usd(x.margin)].join(" | "));
  }
} else {
  summary();
}
