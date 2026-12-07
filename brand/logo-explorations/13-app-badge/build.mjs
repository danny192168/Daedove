// App Icon 05: Badge / Wax Seal (App Icon Version)
// Circular badge designed for app icon constraints.
// Outer ring holds "DAEDOVE" or just the mark.
// Center: minimal dove or vermilion seal dot.
// Works as iOS/Android adaptive icon (circle + rounded square safe zone).
//
//   node build.mjs        -> app-badge.svg      (light)
//   node build.mjs --dark -> app-badge-dark.svg (dark)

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

function flatRing(cx, cy, rOuter, rInner, z, tone = "hi") {
  const outer = S(k.cylinder(cx, cy, rOuter, z, 1, P, 64), { tone, crease: "faint", flat: true });
  const inner = S(k.cylinder(cx, cy, rInner, z, 1, P, 64), { tone: "paper", crease: "none", flat: true });
  return outer + inner;
}

// ============================================================
// BADGE / SEAL - Circular app icon
// Outer ring (thick), inner ring (thin), center seal
// Minimal dove silhouette in center, or just vermilion dot
// ============================================================

const cx = 200;
const cy = 200;

// Outer thick ring
const outerRing = flatRing(cx, cy, 160, 120, 0, "hi");

// Inner thin ring
const innerRing = flatRing(cx, cy, 118, 90, 0.5, "mid");

// Center: vermilion seal (the wax seal / dove's beak)
const seal = accent(flatCircle(cx, cy, 50, 1, "hi"));

// Minimal dove silhouette inside seal (white/ink on vermilion)
// Small, centered, readable
const doveBody = S(k.slabOf({ x: cx - 18, y: cy - 8, w: 36, d: 28, r: 0 }, 2, 1, P, 3, 1), { tone: "paper", crease: "faint", flat: true });
const doveHead = S(k.slabOf({ x: cx + 18, y: cy - 20, w: 20, d: 20, r: 0 }, 2, 1, P, 3, 1), { tone: "paper", crease: "faint", flat: true });
const doveBeak = S(k.slabOf({ x: cx + 38, y: cy - 16, w: 12, d: 8, r: 0 }, 2, 1, P, 3, 1), { tone: "paper", crease: "faint", flat: true });
const doveTail = S(k.slabOf({ x: cx - 28, y: cy + 5, w: 14, d: 18, r: 0 }, 2, 1, P, 3, 1), { tone: "paper", crease: "faint", flat: true });
const doveEye = D([at([cx + 10, cy - 14, 3])], { size: 4, tone: "paper" });

// Four rivets on outer ring (cardinal points)
const rivets = D([
  at([cx, cy - 160, 0.5]),
  at([cx + 160, cy, 0.5]),
  at([cx, cy + 160, 0.5]),
  at([cx - 160, cy, 0.5]),
], { size: 6, tone: "lo" });

const bodySvg = [
  outerRing,
  innerRing,
  seal,
  doveBody,
  doveHead,
  doveTail,
  doveBeak,
  doveEye,
  rivets,
].join("");

const name = dark ? "app-badge-dark" : "app-badge";
const svg = a.assetSvg({
  width: W,
  height: H,
  label: "Circular badge app icon — outer ring, inner ring, vermilion center seal with minimal white dove. Letterpress aesthetic.",
  body: bodySvg,
  paper: PAPER,
  accents: { brand: BEAK },
  weight: 1.2,
  id: name,
});
writeFileSync(join(HERE, `${name}.svg`), svg);
writeFileSync(join(HERE, `${name}.html`), a.previewHtml({ title: name, svg, paper: PAPER, width: W, safe: SAFE }));
console.log(`wrote ${name}.svg (${(svg.length / 1024).toFixed(0)} KB)`);