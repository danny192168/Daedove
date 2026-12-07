// App Icon 03: Geometric Construction
// Built from 4 perfect circles and 1 triangle.
// Mathematical, precise, tech-forward. Reads at 12px.
// Vermilion triangle beak is the only non-circle element.
//
//   node build.mjs         -> app-geometric.svg      (light)
//   node build.mjs --dark  -> app-geometric-dark.svg (dark)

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

function flatRect(cx, cy, w, h, r, z, tone = "hi") {
  const plan = { x: cx - w/2, y: cy - h/2, w, d: h, r };
  return S(k.slabOf(plan, z, 1, P, 3, 1), { tone, crease: "faint", flat: true });
}

// ============================================================
// GEOMETRIC DOVE: 4 circles + 1 triangle
// 1. Body circle (largest)
// 2. Head circle (smaller, tangent to body)
// 3. Wing circle (tangent to body, offset)
// 4. Tail circle (small, tangent to body bottom)
// 5. Beak triangle (vermilion) at head tangent point
// ============================================================

const cx = 200;
const cy = 200;

// 1. Body - largest circle
const body = flatCircle(cx, cy + 20, 90, 0);

// 2. Head - smaller circle, tangent to body at top-right
const head = flatCircle(cx + 70, cy - 60, 45, 0);

// 3. Wing - circle tangent to body center-right
const wing = flatCircle(cx + 30, cy + 20, 55, 0);

// 4. Tail - small circle at bottom
const tail = flatCircle(cx - 20, cy + 95, 28, 0);

// 5. Beak - vermilion triangle at head-body tangent
// Head center (270, 140), radius 45. Tangent at angle -45deg from head center
// Beak points outward from head
const beak = accent(flatRect(cx + 100, cy - 80, 22, 14, 2, 0.5));

// Eye - small dot on head
const eye = D([at([cx + 80, cy - 65, 1])], { size: 10, tone: "hi" });

const bodySvg = [
  tail,
  body,
  wing,
  head,
  eye,
  beak,
].join("");

const name = dark ? "app-geometric-dark" : "app-geometric";
const svg = a.assetSvg({
  width: W,
  height: H,
  label: "Geometric dove — 4 perfect circles (body, head, wing, tail) + vermilion triangle beak. Mathematical precision.",
  body: bodySvg,
  paper: PAPER,
  accents: { brand: BEAK },
  weight: 1.2,
  id: name,
});
writeFileSync(join(HERE, `${name}.svg`), svg);
writeFileSync(join(HERE, `${name}.html`), a.previewHtml({ title: name, svg, paper: PAPER, width: W, safe: SAFE }));
console.log(`wrote ${name}.svg (${(svg.length / 1024).toFixed(0)} KB)`);