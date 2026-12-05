/** The 15 City Guide places in the landing page's moving strip; their real cover photos are loaded by /api/landing/photos. */
export const LANDING_PHOTO_IDS = [
  "vie-cafe-central",
  "ny-via-carota",
  "mel-disciple-roasters",
  "vix-belvedere",
  "ny-pdt",
  "mel-maison-bake",
  "vie-figlmuller",
  "nyx-moma",
  "mel-slowpoke",
  "vix-hotel-motto",
  "ny-buvette",
  "mel-chae",
  "vie-cafe-sacher",
  "ny-carbone",
  "mel-waxflower",
] as const;

export type LandingPhotoId = (typeof LANDING_PHOTO_IDS)[number];
