import "server-only";
import { CITY_GUIDES } from "./city-guides";
import type { PlaceOverride } from "./overrides";
import { readOverrides } from "./overrides-server";

/**
 * A curated place's cover photo URL, resolved on the server the same way the City Guides pick it:
 * the admin's chosen cover, then the place's own photo, then its Google listing (the curator's
 * picked photo, else the best automatic one). Needs GOOGLE_MAPS_API_KEY for Google photos.
 */

type Photo = { name: string; widthPx?: number; heightPx?: number; authorAttributions?: { displayName?: string }[] };

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");

/** Photos the business uploaded itself first (usually the room/food shots), landscape over portrait. */
function autoPick(photos: Photo[], placeName: string): number {
  const name = norm(placeName);
  let best = 0;
  let bestScore = -Infinity;
  photos.forEach((ph, i) => {
    const author = norm(ph.authorAttributions?.[0]?.displayName ?? "");
    const byOwner = !!name && !!author && (author.includes(name) || name.includes(author));
    const score = (byOwner ? 3 : 0) + ((ph.widthPx ?? 0) >= (ph.heightPx ?? 0) ? 1 : 0) - i * 0.01;
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return best;
}

async function media(name: string, key: string, width: number): Promise<string | null> {
  const res = await fetch(`https://places.googleapis.com/v1/${name}/media?maxWidthPx=${width}&skipHttpRedirect=true&key=${key}`, { cache: "no-store" });
  if (!res.ok) return null;
  return ((await res.json()) as { photoUri?: string }).photoUri ?? null;
}

export async function curatedCoverUrl(placeId: string, width = 900, overrides?: Record<string, PlaceOverride>): Promise<string | null> {
  const place = CITY_GUIDES.flatMap((g) => g.sections.flatMap((s) => s.places)).find((p) => p.id === placeId);
  if (!place) return null;
  const o = overrides?.[placeId];
  const cover = o?.photos?.[0];
  if (cover?.kind === "url") return cover.src;
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (cover?.kind === "google") return key ? media(cover.name, key, width) : null;
  if (place.images?.[0]) return place.images[0].src;
  if (!key) return null;
  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": "places.displayName,places.photos" },
    body: JSON.stringify({ textQuery: place.mapsQuery, pageSize: 1 }),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const found = (await res.json()).places?.[0];
  const photos: Photo[] = found?.photos ?? [];
  if (!photos.length) return null;
  const index = place.photo != null ? Math.min(photos.length - 1, Math.max(0, place.photo)) : autoPick(photos, found?.displayName?.text ?? place.name);
  return media(photos[index].name, key, width);
}

/** Resolve several covers at once (admin edits read once). */
export async function curatedCoverUrls(ids: readonly string[], width = 900): Promise<Record<string, string>> {
  let overrides: Record<string, PlaceOverride> = {};
  try {
    overrides = (await readOverrides()) as Record<string, PlaceOverride>;
  } catch {
    /* use the guide as written */
  }
  const out: Record<string, string> = {};
  await Promise.all(
    ids.map(async (id) => {
      try {
        const url = await curatedCoverUrl(id, width, overrides);
        if (url) out[id] = url;
      } catch (e) {
        console.error("[photos] cover", id, e);
      }
    }),
  );
  return out;
}
