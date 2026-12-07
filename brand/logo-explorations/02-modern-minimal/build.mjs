// Logo 02: Modern minimal dove
// Clean, geometric, tech-forward. Built from 4-5 primitive shapes.
// Single weight line, perfect circles, sharp intersections.
// Vermilion accent on the beak only.
//
//   node build.mjs         -> modern-dove.svg      (light)
//   node build.mjs --dark  -> modern-dove-dark.svg (dark)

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
const REGION = { x: 64, y: 64, w: 896, h: 896 };

// Flat, 2D-like projection — azimuth 0 so it reads as a flat mark
const P = a.fitInto(
  [
    [0, 0, 0], [400, 0, 0], [400, 400, 0], [0, 400, 0],
  ],
  REGION,
  { pad: 16, azimuth: 0 },
);

const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (pts, style) => k.dotsSvg(pts, style);
const accent = (svg) => `<g class="ac-brand">${svg}</g>`;

// Flat circle
function flatCircle(cx, cy, r, z, tone = "hi") {
  return S(k.cylinder(cx, cy, r, z, 1, P, 48), { tone, crease: "faint", flat: true });
}

// Flat rounded rect
function flatRect(cx, cy, w, h, r, z, tone = "hi") {
  const plan = { x: cx - w/2, y: cy - h/2, w, d: h, r };
  return S(k.slabOf(plan, z, 1, P, 3, 1), { tone, crease: "faint", flat: true });
}

// ---------- Modern minimal dove: 5 shapes ----------
// 1. Body circle (largest)
const body = flatCircle(200, 220, 110, 0, "hi");

// 2. Head circle (smaller, overlapping)
const head = flatCircle(280, 130, 70, 1, "hi");

// 3. Wing: a circular segment cut from body
const wing = S(k.slabOf({ x: 110, y: 160, w: 120, d: 140, r: 0 }, 2, 1, P, 3, 1), { tone: "mid", crease: "faint", flat: true });

// 4. Tail: triangle-ish shape
const tail = S(k.slabOf({ x: 70, y: 280, w: 80, d: 60, r: 0 }, 2, 1, P, 3, 1), { tone: "mid", crease: "faint", flat: true });

// 5. Beak: vermilion triangle
const beak = accent(S(k.slabOf({ x: 330, y: 100, w: 30, d: 20, r: 0 }, 3, 1, P, 3, 1), { tone: "hi", crease: "faint", flat: true }));

// Eye: single dot
const eye = D([at([295, 115, 4])], { size: 6, tone: "hi" });

// Clean up overlaps with boolean-like subtraction (drawn in painter order)
const bodySvg = [
  tail,
  body,
  wing,
  head,
  eye,
  beak,
].join("");

const name = dark ? "modern-dove-dark" : "modern-dove";
const svg = a.assetSvg({
  width: W,
  height: H,
  label: "A modern minimal dove built from five geometric shapes — body, head, wing, tail, and vermilion beak.",
  body: bodySvg,
  paper: PAPER,
  accents: { brand: BEAK },
  weight: 1.2,
  id: name,
});
writeFileSync(join(HERE, `${name}.svg`), svg);
writeFileSync(join(HERE, `${name}.html`), a.previewHtml({ title: name, svg, paper: PAPER, width: W, safe: SAFE }));
console.log(`wrote ${name}.svg (${(svg.length / 1024).toFixed(0)} KB)`);