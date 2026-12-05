import "server-only";
import { findAirport } from "./airports";
import type { FlightLeg, FlightOffer, Place } from "./types";

/**
 * Flights from Travelpayouts' free Data API (Aviasales prices), with TRAVELPAYOUTS_TOKEN.
 *
 * - `prices_for_dates` returns the cheapest fares Aviasales users found recently for the
 *   route and dates (cached prices, usually from the last 48 hours), not a live search.
 *   Prices are per adult in economy, so they're multiplied by the number of adults.
 * - Each fare links to its Aviasales search, tagged with TRAVELPAYOUTS_MARKER so bookings
 *   earn commission.
 * - Airline names and airport time zones come from Travelpayouts' free data files (no key),
 *   loaded once per server and kept in memory.
 *
 * Responses are reused for 10 minutes for searches and PRICE_CHECK_TTL_MINUTES for
 * planner price checks (the same rules as SearchApi), so repeated searches are free.
 */

const API = "https://api.travelpayouts.com/aviasales/v3/prices_for_dates";
const DATA = "https://api.travelpayouts.com/data/en";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;

/** The API token (TRAVELPAYOUTS_TOKEN; the other names people tend to use work too). */
export function travelpayoutsToken(): string {
  const e = process.env;
  return (e.TRAVELPAYOUTS_TOKEN || e.TRAVELPAYOUTS_API_TOKEN || e.TRAVELPAYOUTS_API_KEY || e.TRAVELPAYOUTS_KEY || "").trim();
}

export function travelpayoutsEnabled() {
  return Boolean(travelpayoutsToken());
}

export const TRAVELPAYOUTS_NOTICE = "Prices are the lowest fares found on Aviasales in the last few days, so check the final price when you book.";

export interface TpParams {
  from: string;
  to: string;
  depart: string; // YYYY-MM-DD
  returnDate?: string;
  adults: number;
  currency: string;
}

// ---------------------------------------------------------------------------
// Cache (identical requests share one response)
// ---------------------------------------------------------------------------

type Entry = { at: number; data: Promise<Json> };
const g = globalThis as unknown as { __tpCache?: Map<string, Entry>; __tpAirlines?: Promise<Map<string, string>>; __tpZones?: Promise<Map<string, string>> };
const cache = (g.__tpCache ??= new Map());

async function getJson(url: string, maxAge: number): Promise<Json> {
  const hit = cache.get(url);
  if (hit && Date.now() - hit.at < maxAge) return hit.data;
  const data = (async () => {
    const res = await fetch(url, { headers: { "X-Access-Token": travelpayoutsToken(), Accept: "application/json" }, cache: "no-store" });
    const text = await res.text();
    let body: Json;
    try {
      body = JSON.parse(text);
    } catch {
      throw new Error(`Travelpayouts ${res.status}: ${text.slice(0, 200)}`);
    }
    if (!res.ok || body?.success === false || body?.error) throw new Error(`Travelpayouts ${res.status}: ${body?.error ?? body?.message ?? text.slice(0, 200)}`);
    return body;
  })();
  cache.set(url, { at: Date.now(), data });
  data.catch(() => cache.delete(url));
  if (cache.size > 500) for (const [k, e] of cache) if (Date.now() - e.at > 24 * 3_600_000) cache.delete(k);
  return data;
}

/** Airline names by IATA code ("BA" → "British Airways"); empty if the file can't be loaded. */
function airlines(): Promise<Map<string, string>> {
  g.__tpAirlines ??= fetch(`${DATA}/airlines.json`)
    .then((r) => (r.ok ? r.json() : []))
    .then((list: Json[]) => new Map(list.filter((a) => a?.code).map((a) => [String(a.code), String(a.name_translations?.en ?? a.name ?? a.code)])))
    .catch(() => {
      g.__tpAirlines = undefined; // try again next time
      return new Map();
    });
  return g.__tpAirlines;
}

/** Airport time zones by IATA code ("LHR" → "Europe/London"), for local arrival times. */
function zones(): Promise<Map<string, string>> {
  g.__tpZones ??= fetch(`${DATA}/airports.json`)
    .then((r) => (r.ok ? r.json() : []))
    .then((list: Json[]) => new Map(list.filter((a) => a?.code && a?.time_zone).map((a) => [String(a.code), String(a.time_zone)])))
    .catch(() => {
      g.__tpZones = undefined;
      return new Map();
    });
  return g.__tpZones;
}

// ---------------------------------------------------------------------------
// Times
// ---------------------------------------------------------------------------

/** "2026-03-01T07:15:00+01:00" → "2026-03-01T07:15" (the local time as written). */
const localOf = (iso: string) => iso.slice(0, 16);

/** Local time in `zone` at the instant `ms`, as "YYYY-MM-DDTHH:MM". */
function inZone(ms: number, zone: string | undefined, fallbackOffsetMins: number): string {
  if (zone) {
    try {
      const parts = Object.fromEntries(
        new Intl.DateTimeFormat("en-GB", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
          .formatToParts(new Date(ms))
          .map((p) => [p.type, p.value]),
      );
      return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
    } catch {
      /* unknown zone: use the departure's offset */
    }
  }
  return new Date(ms + fallbackOffsetMins * 60_000).toISOString().slice(0, 16);
}

function offsetMins(iso: string): number {
  const m = /([+-])(\d{2}):?(\d{2})$/.exec(iso);
  if (!m) return 0;
  return (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3]));
}

function place(code: string): Place {
  return findAirport(code) ?? { code, name: code, city: code, country: "", lat: 0, lng: 0 };
}

// ---------------------------------------------------------------------------
// Search
// ---------------------------------------------------------------------------

/** Aviasales link for a fare, with our marker for commission. */
export function aviasalesLink(path: string | undefined, p: TpParams): string {
  const marker = (process.env.TRAVELPAYOUTS_MARKER || process.env.TRAVELPAYOUTS_PARTNER_ID || "").trim();
  let url: URL;
  if (path) {
    url = new URL(path, "https://www.aviasales.com");
  } else {
    // Aviasales search path: ORIGIN + DDMM + DESTINATION (+ DDMM for the return) + adults
    const ddmm = (d: string) => d.slice(8, 10) + d.slice(5, 7);
    url = new URL(`/search/${p.from}${ddmm(p.depart)}${p.to}${p.returnDate ? ddmm(p.returnDate) : ""}${p.adults}`, "https://www.aviasales.com");
  }
  if (marker) url.searchParams.set("marker", marker);
  return url.toString();
}

function leg(from: string, to: string, departIso: string, mins: number, stops: number, carrierCode: string, carrier: string, flightNo: string, zone: Map<string, string>): FlightLeg {
  const start = Date.parse(departIso);
  return {
    from: place(from),
    to: place(to),
    carrier,
    carrierCode,
    flightNumber: flightNo ? `${carrierCode} ${flightNo}` : carrierCode,
    depart: localOf(departIso),
    arrive: Number.isFinite(start) && mins ? inZone(start + mins * 60_000, zone.get(to), offsetMins(departIso)) : localOf(departIso),
    stops,
    durationMins: mins,
  };
}

/** The cheapest recent fares for the route and exact dates, cheapest first. */
export async function travelpayoutsSearch(p: TpParams, maxAge = 10 * 60_000): Promise<FlightOffer[]> {
  const qs = new URLSearchParams({
    origin: p.from,
    destination: p.to,
    departure_at: p.depart,
    one_way: p.returnDate ? "false" : "true",
    direct: "false",
    sorting: "price",
    unique: "false",
    currency: p.currency.toLowerCase(),
    limit: "30",
    page: "1",
    market: process.env.TRAVELPAYOUTS_MARKET || "",
  });
  if (p.returnDate) qs.set("return_at", p.returnDate);
  if (!qs.get("market")) qs.delete("market");

  const [data, names, zone] = await Promise.all([getJson(`${API}?${qs}`, maxAge), airlines(), zones()]);
  const list: Json[] = Array.isArray(data?.data) ? data.data : [];
  const currency = String(data?.currency ?? p.currency).toUpperCase();
  const adults = Math.max(1, p.adults);

  const offers: FlightOffer[] = [];
  list.forEach((r, i) => {
    const price = Number(r?.price ?? r?.value);
    if (!Number.isFinite(price) || price <= 0 || !r?.departure_at) return;
    // Exact dates only (the API can return nearby days when a date has no fares)
    if (String(r.departure_at).slice(0, 10) !== p.depart) return;
    if (p.returnDate && String(r.return_at ?? "").slice(0, 10) !== p.returnDate) return;

    const code = String(r.airline ?? "").toUpperCase();
    const carrier = names.get(code) ?? code;
    const from = String(r.origin_airport ?? r.origin ?? p.from).toUpperCase();
    const to = String(r.destination_airport ?? r.destination ?? p.to).toUpperCase();
    const outMins = Number(r.duration_to ?? (p.returnDate ? 0 : r.duration)) || 0;
    const backMins = Number(r.duration_back) || 0;
    const flightNo = r.flight_number != null ? String(r.flight_number) : "";

    const legs: FlightLeg[] = [leg(from, to, String(r.departure_at), outMins, Number(r.transfers) || 0, code, carrier, flightNo, zone)];
    // The return flight's number isn't given; only the airline is
    if (p.returnDate && r.return_at) legs.push(leg(to, from, String(r.return_at), backMins, Number(r.return_transfers) || 0, code, carrier, "", zone));

    const total = Math.round(price * adults);
    const url = aviasalesLink(r.link, p);
    offers.push({
      id: `tp-${code}${flightNo}-${String(r.departure_at).slice(0, 16)}-${String(r.return_at ?? "").slice(0, 16)}-${i}`,
      legs,
      price: total,
      currency,
      cabin: "economy",
      passengers: adults,
      bookingUrl: url,
      bookingOptions: [{ name: "Aviasales", price: total, url }],
      provider: "Aviasales",
    });
  });
  return offers.sort((a, b) => a.price - b.price);
}
