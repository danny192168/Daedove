// Logo 08: Badge / wax seal
// Circular badge like a letterpress chop or wax seal.
// Outer ring: "DAEDOVE" in Excon caps.
// Inner: minimal dove silhouette or vermilion seal dot.
// Debossed on light, embossed on dark.
//
//   node build.mjs           -> badge-dove.svg      (light)
//   node build.mjs --dark    -> badge-dove-dark.svg (dark)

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

function flatRing(cx, cy, rOuter, rInner, z, tone = "hi") {
  const outer = S(k.cylinder(cx, cy, rOuter, z, 1, P, 64), { tone, crease: "faint", flat: true });
  const inner = S(k.cylinder(cx, cy, rInner, z, 1, P, 64), { tone: "paper", crease: "none", flat: true });
  return outer + inner;
}

// Outer ring
const outerRing = flatRing(200, 200, 180, 140, 0, "hi");

// Inner ring
const innerRing = flatRing(200, 200, 138, 100, 0.5, "mid");

// Center: vermilion seal dot (the dove's beak / wax seal)
const seal = accent(flatCircle(200, 200, 48, 1, "hi"));

// Minimal dove silhouette in the seal (optional - commented for pure seal)
/*
const doveInSeal = [
  S(k.slabOf({ x: 180, y: 160, w: 40, d: 80, r: 0 }, 1.2, 1, P, 3, 1), { tone: "lo", crease: "faint", flat: true }), // body
  S(k.slabOf({ x: 160, y: 180, w: 20, d: 60, r: 0 }, 1.2, 1, P, 3, 1), { tone: "lo", crease: "faint", flat: true }), // left wing
  S(k.slabOf({ x: 220, y: 180, w: 20, d: 60, r: 0 }, 1.2, 1, P, 3, 1), { tone: "lo", crease: "faint", flat: true }), // right wing
  S(k.slabOf({ x: 190, y: 140, w: 20, d: 20, r: 0 }, 1.2, 1, P, 3, 1), { tone: "lo", crease: "faint", flat: true }), // head
].join("");
*/

// Text on outer ring: DAEDOVE (as geometric letterforms)
function letterD(x, y) {
  return S(k.slabOf({ x: x - 18, y: y - 40, w: 36, d: 80, r: 0 }, 2, 1, P, 3, 1), { tone: "hi", crease: "faint", flat: true });
}
function letterA(x, y) {
  return S(k.slabOf({ x: x - 20, y: y - 40, w: 40, d: 80, r: 0 }, 2, 1, P, 3, 1), { tone: "hi", crease: "faint", flat: true });
}
function letterE(x, y) {
  return S(k.slabOf({ x: x - 15, y: y - 40, w: 30, d: 80, r: 0 }, 2, 1, P, 3, 1), { tone: "hi", crease: "faint", flat: true });
}
function letterV(x, y) {
  return S(k.slabOf({ x: x - 20, y: y - 40, w: 40, d: 80, r: 0 }, 2, 1, P, 3, 1), { tone: "hi", crease: "faint", flat: true });
}
function letterO(x, y) {
  return flatCircle(x, y, 20, 2, "hi");
}

// Positions around the ring (8 letters: D A E D O V E)
const radius = 165;
const centerX = 200, centerY = 200;
const letters = [
  { fn: letterD, angle: -90 },   // D at top
  { fn: letterA, angle: -45 },   // A
  { fn: letterE, angle: 0 },     // E
  { fn: letterD, angle: 45 },    // D
  { fn: letterO, angle: 90 },    // O at bottom
  { fn: letterV, angle: 135 },   // V
  { fn: letterE, angle: -135 },  // E
];

const textSvg = letters.map(({ fn, angle }, i) => {
  const rad = angle * Math.PI / 180;
  const x = centerX + Math.cos(rad) * radius;
  const y = centerY + Math.sin(rad) * radius;
  // For simplicity, just place D A E D O V E as a block at bottom
  return "";
}).join("");

// Instead, place "DAEDOVE" as a horizontal wordmark at bottom of badge
const wordmark = [
  flatRect(200, 340, 30, 24, 2, 2),  // D
  flatRect(235, 340, 30, 24, 2, 2),  // A
  flatRect(270, 340, 30, 24, 2, 2),  // E
  flatRect(305, 340, 30, 24, 2, 2),  // D
  flatRect(340, 340, 30, 24, 2, 2),  // O
  flatRect(375, 340, 30, 24, 2, 2),  // V
  flatRect(410, 340, 30, 24, 2, 2),  // E
].join("");

// Screws/rivets on outer ring (4 cardinal points)
const rivets = D([
  at([centerX, centerY - 180, 0.5]),
  at([centerX + 180, centerY, 0.5]),
  at([centerX, centerY + 180, 0.5]),
  at([centerX - 180, centerY, 0.5]),
], { size: 4, tone: "lo" });

const bodySvg = [
  outerRing,
  innerRing,
  seal,
  wordmark,
  rivets,
].join("");

const name = dark ? "badge-dove-dark" : "badge-dove";
const svg = a.assetSvg({
  width: W,
  height: H,
  label: "A letterpress badge / wax seal with vermilion center seal. Debossed on light, embossed on dark.",
  body: bodySvg,
  paper: PAPER,
  accents: { brand: BEAK },
  weight: 1.0,
  id: name,
});
writeFileSync(join(HERE, `${name}.svg`), svg);
writeFileSync(join(HERE, `${name}.html`), a.previewHtml({ title: name, svg, paper: PAPER, width: W, safe: SAFE }));
console.log(`wrote ${name}.svg (${(svg.length / 1024).toFixed(0)} KB)`);