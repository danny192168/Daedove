// App Icon 01: Clean Dove Silhouette
// A single, solid dove shape — centered, balanced, readable at 16px.
// No fine details, pure silhouette. The classic app icon approach.
//
//   node build.mjs         -> app-silhouette.svg      (light: charcoal on bone)
//   node build.mjs --dark  -> app-silhouette-dark.svg (dark: bone on charcoal)

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../../.agents/skills/anatomy-asset/kit/iso-kit.mjs";
import * as a from "../../../.agents/skills/anatomy-asset/kit/asset.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const dark = process.argv.includes("--dark");
const PAPER = dark ? "#1B1A18" : "#F4F0E6";
const INK = dark ? "#F4F0E6" : "#1B1A18";
const BEAK = "#C63624";
const W = 1024;
const H = 1024;
const SAFE = { x: 0, y: 0, w: 0, h: 0 };
// App icons need ~15% padding for platform corner rounding
const REGION = { x: 140, y: 140, w: 744, h: 744 };

const P = a.fitInto(
  [[0, 0, 0], [400, 0, 0], [400, 400, 0], [0, 400, 0]],
  REGION,
  { pad: 16, azimuth: 0 },
);

const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (pts, style) => k.dotsSvg(pts, style);
const accent = (svg) => `<g class="ac-brand">${svg}</g>`;

function flatCircle(cx, cy, r, z, tone = "hi") {
  return S(k.cylinder(cx, cy, r, z, 1, P, 64), { tone, crease: "faint", flat: true });
}

function flatRect(cx, cy, w, h, r, z, tone = "hi") {
  const plan = { x: cx - w/2, y: cy - h/2, w, d: h, r };
  return S(k.slabOf(plan, z, 1, P, 3, 1), { tone, crease: "faint", flat: true });
}

// ============================================================
// DOVE SILHOUETTE - Single solid shape, centered
// Built from simple geometric primitives that read as a dove
// at any size from 16px to 1024px
// ============================================================

const cx = 200;
const cy = 200;

// Body: main oval
const body = flatRect(cx, cy + 10, 160, 100, 50, 0);

// Head: circle overlapping body
const head = flatCircle(cx + 70, cy - 30, 50, 0);

// Wing: curved shape on body
const wing = S(k.slabOf({ x: cx - 20, y: cy - 10, w: 120, d: 80, r: 0 }, 0, 1, P, 3, 1), { tone: "hi", crease: "faint", flat: true });

// Tail: three feather shapes
const tail1 = flatRect(cx - 50, cy + 55, 28, 45, 4, 0);
const tail2 = flatRect(cx - 22, cy + 48, 32, 55, 4, 0);
const tail3 = flatRect(cx + 6, cy + 55, 28, 45, 4, 0);

// Beak: small triangle - VERMILION ACCENT
const beak = accent(flatRect(cx + 108, cy - 22, 18, 14, 2, 0.5));

// Eye: subtle dot (same color as body, just positioned)
const eye = D([at([cx + 82, cy - 38, 1])], { size: 8, tone: "hi" });

const bodySvg = [
  tail1, tail2, tail3,
  body,
  wing,
  head,
  eye,
  beak,
].join("");

const name = dark ? "app-silhouette-dark" : "app-silhouette";
const svg = a.assetSvg({
  width: W,
  height: H,
  label: "Clean dove silhouette app icon — single solid charcoal shape with vermilion beak, centered for 16px readability.",
  body: bodySvg,
  paper: PAPER,
  accents: { brand: BEAK },
  weight: 1.2,
  id: name,
});
writeFileSync(join(HERE, `${name}.svg`), svg);
writeFileSync(join(HERE, `${name}.html`), a.previewHtml({ title: name, svg, paper: PAPER, width: W, safe: SAFE }));
console.log(`wrote ${name}.svg (${(svg.length / 1024).toFixed(0)} KB)`);