/** City Guide places whose real photos the landing page clips show (Vienna). */
export const LANDING_PHOTO_IDS = [
  "vie-cafe-central",
  "vie-figlmuller",
  "vix-belvedere",
  "vie-steirereck",
  "vie-markterei",
  "vix-hotel-motto",
  "vie-cafe-diglas",
  "vie-cafe-sacher",
  "vie-jonas-reindl",
  "vie-cafe-schwarzenberg",
  "vix-max-brown",
  "vix-25hours",
] as const;

export type LandingPhotoId = (typeof LANDING_PHOTO_IDS)[number];
