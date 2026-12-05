import "server-only";
import type { BookingOption, Hotel } from "./types";
import type { HotelPage, HotelSearchParams } from "./searchapi-hotels";

/**
 * Hotels and live rates from LiteAPI (Nuitee), with LITEAPI_KEY.
 *
 * - Search: the place typed ("Vienna", "Shoreditch, London") → LiteAPI place id → hotels there
 *   (name, stars, photos, rating, location) → live rates for the dates, priced in our own UI.
 * - The rates are LiteAPI's retail prices, which include the commission set in the LiteAPI
 *   dashboard; LiteAPI pays that commission on bookings made through it.
 * - Booking: LITEAPI_BOOKING_URL_TEMPLATE, normally your LiteAPI white-label site, with
 *   {hotelId} {checkin} {checkout} {adults} {currency} filled in. Without it, Book opens
 *   Google Hotels for that hotel (no commission).
 *
 * Responses are reused for 10 minutes (searches) or PRICE_CHECK_TTL_MINUTES (planner price checks).
 * Parsing is defensive: several field names are accepted, and a hotel without a rate is skipped.
 */

const BASE = "https://api.liteapi.travel/v3.0";
const PER_PAGE = 30;
const COLORS = ["#C9B8A4", "#B9C4CC", "#C7CBB5", "#D3C2B0", "#B7C7BD", "#CDBFCB"];
export const LITE_PREFIX = "lite-";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;

export function liteApiEnabled() {
  return Boolean(process.env.LITEAPI_KEY) && process.env.HOTEL_PROVIDER !== "mock";
}

// ---------------------------------------------------------------------------
// Requests (identical ones share one response)
// ---------------------------------------------------------------------------

type Entry = { at: number; data: Promise<Json> };
const g = globalThis as unknown as { __liteCache?: Map<string, Entry> };
const cache = (g.__liteCache ??= new Map());

function call(path: string, opts: { query?: Record<string, string | number | undefined>; body?: unknown; maxAge?: number } = {}): Promise<Json> {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(opts.query ?? {})) if (v !== undefined && v !== "") qs.set(k, String(v));
  const url = `${BASE}${path}${qs.size ? `?${qs}` : ""}`;
  const key = `${url} ${opts.body ? JSON.stringify(opts.body) : ""}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < (opts.maxAge ?? 10 * 60_000)) return hit.data;

  const data = (async () => {
    const started = Date.now();
    const res = await fetch(url, {
      method: opts.body ? "POST" : "GET",
      headers: { "X-API-Key": process.env.LITEAPI_KEY ?? "", Accept: "application/json", ...(opts.body ? { "Content-Type": "application/json" } : {}) },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      cache: "no-store",
    });
    const text = await res.text();
    console.log(`[liteapi] ${opts.body ? "POST" : "GET"} ${path} ${res.status} — ${((Date.now() - started) / 1000).toFixed(1)}s`);
    let body: Json;
    try {
      body = JSON.parse(text);
    } catch {
      throw new Error(`LiteAPI ${res.status}: ${text.slice(0, 200)}`);
    }
    if (!res.ok) throw new Error(`LiteAPI ${res.status}: ${body?.error?.message ?? body?.message ?? text.slice(0, 200)}`);
    return body;
  })();
  cache.set(key, { at: Date.now(), data });
  data.catch(() => cache.delete(key));
  if (cache.size > 500) for (const [k, e] of cache) if (Date.now() - e.at > 24 * 3_600_000) cache.delete(k);
  return data;
}

// ---------------------------------------------------------------------------
// Parsing
// ---------------------------------------------------------------------------

const str = (...vals: unknown[]) => vals.find((v) => typeof v === "string" && v.trim()) as string | undefined;

function num(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim()) {
    const n = Number(v.replace(/[^\d.-]/g, ""));
    return Number.isFinite(n) ? n : null;
  }
  if (Array.isArray(v)) return num(v[0]);
  if (v && typeof v === "object") return num((v as Json).amount ?? (v as Json).value ?? (v as Json).total);
  return null;
}

const nightsOf = (checkIn: string, checkOut: string) => Math.max(1, Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86_400_000));

/** Where Book goes: the white-label site when it's set up, else Google Hotels. */
export function liteBookingUrl(hotelId: string, name: string, city: string, p: { checkIn: string; checkOut: string; adults: number; currency: string }) {
  const t = process.env.LITEAPI_BOOKING_URL_TEMPLATE;
  if (t) {
    return t
      .replaceAll("{hotelId}", encodeURIComponent(hotelId))
      .replaceAll("{checkin}", p.checkIn)
      .replaceAll("{checkout}", p.checkOut)
      .replaceAll("{adults}", String(p.adults))
      .replaceAll("{currency}", p.currency)
      .replaceAll("{name}", encodeURIComponent(name));
  }
  const q = encodeURIComponent(`${name} ${city}`.trim());
  return `https://www.google.com/travel/search?q=${q}&checkin=${p.checkIn}&checkout=${p.checkOut}`;
}

interface Rate {
  total: number;
  currency: string;
  room: string;
  terms: string;
}

/** The cheapest offer for each hotel in a rates response. */
function cheapestRates(data: Json): Map<string, Rate> {
  const out = new Map<string, Rate>();
  for (const h of Array.isArray(data?.data) ? data.data : []) {
    const id = String(h?.hotelId ?? h?.id ?? "");
    if (!id) continue;
    for (const rt of Array.isArray(h?.roomTypes) ? h.roomTypes : []) {
      const rate = Array.isArray(rt?.rates) ? rt.rates[0] : undefined;
      const total = num(rt?.offerRetailRate) ?? num(rate?.retailRate?.total) ?? num(rt?.suggestedSellingPrice);
      if (total == null || total <= 0) continue;
      const currency = str(rt?.offerRetailRate?.currency, rate?.retailRate?.total?.[0]?.currency) ?? "";
      const refundable = rate?.cancellationPolicies?.refundableTag;
      const terms = [str(rate?.boardName), refundable === "RFN" ? "Free cancellation" : refundable === "NRFN" ? "Non-refundable" : undefined].filter(Boolean).join(" · ");
      const prev = out.get(id);
      if (!prev || total < prev.total) out.set(id, { total, currency, room: str(rate?.name, rt?.name) ?? "", terms });
    }
  }
  return out;
}

function hotelFrom(info: Json, id: string, rate: Rate, p: HotelSearchParams, i: number): Hotel {
  const nights = nightsOf(p.checkIn, p.checkOut);
  const name = str(info?.name) ?? "Hotel";
  const city = str(info?.city) ?? p.q;
  let rating = num(info?.rating ?? info?.reviewScore ?? info?.guestRating) ?? 0;
  if (rating > 5) rating = rating / 2; // LiteAPI scores are out of 10; the app shows out of 5
  const images: string[] = [];
  const addImg = (v: unknown) => {
    const u = typeof v === "string" ? v : str((v as Json)?.url, (v as Json)?.urlHd);
    if (u && /^https?:/.test(u) && !images.includes(u)) images.push(u);
  };
  addImg(info?.main_photo);
  addImg(info?.thumbnail);
  (Array.isArray(info?.hotelImages) ? info.hotelImages : Array.isArray(info?.images) ? info.images : []).slice(0, 12).forEach(addImg);
  const currency = rate.currency || p.currency;
  const url = liteBookingUrl(id, name, city, { ...p, currency });
  const nightly = Math.round(rate.total / nights);
  const option: BookingOption = { name: "Book direct", price: nightly, total: Math.round(rate.total), url, room: rate.room || undefined, terms: rate.terms || undefined };
  return {
    id: `${LITE_PREFIX}${id}`,
    name,
    stars: Math.round(num(info?.stars ?? info?.starRating) ?? 0),
    area: str(info?.address, info?.neighbourhood) ?? "",
    city,
    lat: num(info?.latitude ?? info?.location?.latitude) ?? 0,
    lng: num(info?.longitude ?? info?.location?.longitude) ?? 0,
    rating,
    reviews: num(info?.reviewCount ?? info?.reviewsCount) ?? 0,
    tags: [],
    amenities: (Array.isArray(info?.facilities) ? info.facilities : [])
      .map((f: Json) => (typeof f === "string" ? f : str(f?.name)))
      .filter(Boolean)
      .slice(0, 12),
    pricePerNight: nightly,
    totalPrice: Math.round(rate.total),
    currency,
    provider: "LiteAPI",
    roomType: rate.room,
    bookingUrl: url,
    bookingOptions: [option],
    imageColor: COLORS[i % COLORS.length],
    images,
  };
}

// ---------------------------------------------------------------------------
// Search
// ---------------------------------------------------------------------------

/** LiteAPI's place id for what was typed (a city, area or landmark), or null. */
async function placeIdFor(q: string): Promise<string | null> {
  const data = await call("/data/places", { query: { textQuery: q }, maxAge: 7 * 24 * 3_600_000 });
  const first = (Array.isArray(data?.data) ? data.data : [])[0];
  return str(first?.placeId, first?.place_id, first?.id) ?? null;
}

function ratesBody(p: HotelSearchParams, where: Record<string, unknown>) {
  return {
    ...where,
    checkin: p.checkIn,
    checkout: p.checkOut,
    currency: p.currency,
    guestNationality: process.env.LITEAPI_GUEST_NATIONALITY || "GB",
    occupancies: [{ adults: p.adults }],
    timeout: 12,
    maxRatesPerHotel: 1,
  };
}

/** One page of hotels with rates for the place and dates (30 hotels looked up per page). */
export async function liteHotelsPage(p: HotelSearchParams, maxAge?: number): Promise<HotelPage> {
  const page = Math.max(1, p.page ?? 1);
  const placeId = await placeIdFor(p.q);
  if (!placeId) return { hotels: [], page, hasMore: false };

  // The hotels there (details and photos), then live rates for them
  const list = await call("/data/hotels", { query: { placeId, limit: PER_PAGE, offset: (page - 1) * PER_PAGE }, maxAge: 24 * 3_600_000 });
  const infos: Json[] = Array.isArray(list?.data) ? list.data : [];
  const byId = new Map<string, Json>(infos.map((h) => [String(h?.id ?? h?.hotelId), h]));
  const where = infos.length ? { hotelIds: [...byId.keys()] } : { placeId, limit: PER_PAGE };
  const rates = await call("/hotels/rates", { body: ratesBody(p, { ...where, includeHotelData: true }), maxAge });
  // Hotel details that came back with the rates fill any gaps
  for (const h of Array.isArray(rates?.hotels) ? rates.hotels : []) {
    const id = String(h?.id ?? h?.hotelId ?? "");
    if (id && !byId.has(id)) byId.set(id, h);
  }
  const hotels: Hotel[] = [];
  let i = 0;
  for (const [id, rate] of cheapestRates(rates)) hotels.push(hotelFrom(byId.get(id), id, rate, p, i++));
  hotels.sort((a, b) => a.pricePerNight - b.pricePerNight);
  return { hotels, page, total: num(list?.total) ?? undefined, hasMore: infos.length >= PER_PAGE };
}

/** Hotels with rates for a place (first page only), e.g. for the assistant's price lookups. */
export async function liteHotels(p: HotelSearchParams, maxAge?: number): Promise<Hotel[]> {
  return (await liteHotelsPage({ ...p, page: 1 }, maxAge)).hotels;
}

/** Current price of one LiteAPI hotel for a saved stay (stay total), or null if it has no rate. */
export async function liteStayPrice(
  s: { hotelId: string; name: string; city: string; checkIn: string; checkOut: string; guests?: number; currency: string },
  maxAge?: number,
): Promise<{ price: number; bookingUrl: string; bookingOptions: BookingOption[] } | null> {
  const id = s.hotelId.slice(LITE_PREFIX.length);
  const p: HotelSearchParams = { q: s.city, checkIn: s.checkIn, checkOut: s.checkOut, adults: s.guests ?? 2, currency: s.currency };
  const rates = await call("/hotels/rates", { body: ratesBody(p, { hotelIds: [id] }), maxAge });
  const rate = cheapestRates(rates).get(id);
  if (!rate) return null;
  const h = hotelFrom({ name: s.name, city: s.city }, id, rate, p, 0);
  return { price: h.totalPrice ?? h.pricePerNight * nightsOf(s.checkIn, s.checkOut), bookingUrl: h.bookingUrl, bookingOptions: h.bookingOptions ?? [] };
}
