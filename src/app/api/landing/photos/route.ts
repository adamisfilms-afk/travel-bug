import { NextResponse } from "next/server";
import { curatedCoverUrls } from "@/lib/curated/photos-server";
import { LANDING_PHOTO_IDS } from "@/lib/landingPhotos";

/**
 * Real City Guide photos for the landing page strip: { [placeId]: url }. Public. Looked up once and
 * kept for 6 hours (in memory, and in Vercel's CDN via s-maxage), so visitors don't each cost Google
 * lookups.
 */

const KEEP_MS = 6 * 3_600_000;
const g = globalThis as unknown as { __landingPhotos?: { at: number; photos: Record<string, string> } };

export async function GET() {
  const hit = g.__landingPhotos;
  let photos = hit && Date.now() - hit.at < KEEP_MS ? hit.photos : null;
  if (!photos) {
    photos = await curatedCoverUrls(LANDING_PHOTO_IDS, 900);
    if (Object.keys(photos).length) g.__landingPhotos = { at: Date.now(), photos };
  }
  return NextResponse.json(
    { photos },
    { headers: { "Cache-Control": Object.keys(photos).length ? "public, s-maxage=21600, stale-while-revalidate=86400" : "no-store" } },
  );
}
