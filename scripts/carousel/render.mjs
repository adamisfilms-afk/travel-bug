#!/usr/bin/env node
/**
 * Renders an Instagram carousel (1080×1350 PNGs) from a JSON file, in the wheretonext guide style:
 *
 *   slide 1   hero: full-bleed photo, darkened + grain, big serif title and a small subtitle
 *   slide 2+  one place each, alternating "full" (full-bleed) and "border" (photo inset on white)
 *
 *   node scripts/carousel/render.mjs social/vienna-eat/carousel.json
 *
 * Images are paths relative to the JSON file. Use only photos you own or are licensed to post
 * (see public/curated/README.md): Google Places photos are not licensed for social posts.
 *
 * JSON shape:
 * {
 *   "title": "Vienna\nCity Guide", "subtitle": "best places to eat",
 *   "hero": { "image": "photos/hero.jpg", "focus": "50% 40%" },
 *   "slides": [{ "name": "Café Central", "area": "Innere Stadt", "image": "photos/cafe-central.jpg",
 *                "layout": "full" | "border", "focus": "50% 50%", "darken": 0.35 }],
 *   "out": "out"                       // folder for the PNGs, relative to the JSON file
 * }
 */
import { readFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, resolve, extname } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const W = 1080;
const H = 1350;
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const CREAM = "#F1EEE2";

const configPath = process.argv[2];
if (!configPath) {
  console.error("Usage: node scripts/carousel/render.mjs <carousel.json>");
  process.exit(1);
}
const base = dirname(resolve(configPath));
const cfg = JSON.parse(readFileSync(configPath, "utf8"));

const font = (pkg, file) => readFileSync(resolve(ROOT, "node_modules/@fontsource", pkg, "files", file)).toString("base64");
const FONTS = `
@font-face { font-family: Playfair; font-weight: 400; src: url(data:font/woff2;base64,${font("playfair-display", "playfair-display-latin-400-normal.woff2")}) format("woff2"); }
@font-face { font-family: Playfair; font-weight: 400; src: url(data:font/woff2;base64,${font("playfair-display", "playfair-display-latin-ext-400-normal.woff2")}) format("woff2"); unicode-range: U+0100-024F; }
@font-face { font-family: Inter; font-weight: 400; src: url(data:font/woff2;base64,${font("inter", "inter-latin-400-normal.woff2")}) format("woff2"); }
@font-face { font-family: Inter; font-weight: 400; src: url(data:font/woff2;base64,${font("inter", "inter-latin-ext-400-normal.woff2")}) format("woff2"); unicode-range: U+0100-024F; }`;

/** Film grain: fractal noise, blended over the photo. */
const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='400'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 1.1 -0.1'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>`,
)}")`;

function image(src) {
  const p = resolve(base, src);
  if (!existsSync(p)) throw new Error(`Image not found: ${p}`);
  const type = { ".png": "png", ".webp": "webp" }[extname(p).toLowerCase()] ?? "jpeg";
  return `data:image/${type};base64,${readFileSync(p).toString("base64")}`;
}

const esc = (s = "") => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** A photo with darkening and grain, filling its box. */
const photo = ({ image: src, focus = "50% 50%", darken = 0.35 }, radius = 0) => `
  <div class="photo" style="border-radius:${radius}px">
    <img src="${image(src)}" style="object-position:${focus}">
    <div class="shade" style="background:
      linear-gradient(to top, rgba(0,0,0,${Math.min(0.75, darken + 0.3)}) 0%, rgba(0,0,0,0) 45%),
      rgba(0,0,0,${darken})"></div>
    <div class="grain"></div>
  </div>`;

const CSS = `${FONTS}
* { margin: 0; padding: 0; box-sizing: border-box; }
body { width: ${W}px; height: ${H}px; overflow: hidden; background: #fff; color: ${CREAM}; -webkit-font-smoothing: antialiased; }
.slide { position: relative; width: ${W}px; height: ${H}px; }
.photo { position: absolute; inset: 0; overflow: hidden; }
.photo img { width: 100%; height: 100%; object-fit: cover; display: block; filter: saturate(0.92) contrast(1.04); }
.shade, .grain { position: absolute; inset: 0; }
.grain { background-image: ${GRAIN}; background-size: 400px 400px; opacity: 0.16; mix-blend-mode: overlay; }
.serif { font-family: Playfair, Georgia, serif; font-weight: 400; letter-spacing: -0.01em; }
.sans { font-family: Inter, system-ui, sans-serif; font-weight: 400; }
.hero-title { position: absolute; top: 205px; left: 0; right: 0; text-align: center; font-size: 168px; line-height: 0.98; white-space: pre-line; text-shadow: 0 2px 30px rgba(0,0,0,.25); }
.hero-sub { position: absolute; top: 895px; left: 0; right: 0; text-align: center; font-size: 46px; }
.label { position: absolute; left: 115px; right: 80px; bottom: 120px; }
.label .name { font-size: 124px; line-height: 1; }
.label .area { font-size: 30px; margin-top: 16px; }
.border .frame { position: absolute; left: 38px; top: 34px; right: 38px; bottom: 34px; }
.border .label { left: 82px; bottom: 112px; }
`;

function heroHtml() {
  return `<div class="slide">${photo(cfg.hero)}
    <h1 class="hero-title serif">${esc(cfg.title)}</h1>
    <p class="hero-sub sans">${esc(cfg.subtitle)}</p></div>`;
}

function placeHtml(s, i) {
  const layout = s.layout ?? (i % 2 === 0 ? "border" : "full");
  const size = s.name.length > 14 ? 96 : s.name.length > 10 ? 112 : 124;
  const label = `<div class="label"><div class="name serif" style="font-size:${size}px">${esc(s.name)}</div><div class="area sans">${esc(s.area)}</div></div>`;
  return layout === "border"
    ? `<div class="slide border"><div class="frame">${photo(s, 10)}${label}</div></div>`
    : `<div class="slide">${photo(s)}${label}</div>`;
}

const outDir = resolve(base, cfg.out ?? "out");
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const slides = [heroHtml(), ...cfg.slides.map(placeHtml)];
for (const [i, body] of slides.entries()) {
  await page.setContent(`<!DOCTYPE html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${body}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  const file = resolve(outDir, `${String(i + 1).padStart(2, "0")}.png`);
  await page.screenshot({ path: file });
  console.log(file);
}
await browser.close();
