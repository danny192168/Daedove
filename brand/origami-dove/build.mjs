// Daedove logo — origami dove.
// A geometric folded-paper dove built from 7 flat planes. Each plane shades
// like real paper: top-lit, undersides darker. Vermilion only on the beak fold.
// Two variants: light (charcoal on bone) and dark (bone on charcoal).
//
//   node build.mjs         -> origami-dove.svg      (light page)
//   node build.mjs --dark  -> origami-dove-dark.svg (dark page)

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../.agents/skills/anatomy-asset/kit/iso-kit.mjs";
import * as a from "../../.agents/skills/anatomy-asset/kit/asset.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const dark = process.argv.includes("--dark");
const PAPER = dark ? "#1B1A18" : "#F4F0E6";
const INK = dark ? "#F4F0E6" : "#1B1A18";
const MUTED = dark ? "#8A8276" : "#7E756A";
const BEAK = "#C63624";
const W = 1024;
const H = 1024;
const SAFE = { x: 0, y: 0, w: 0, h: 0 };
const REGION = { x: 52, y: 52, w: 920, h: 920 };

// World: a single plane at z=0, viewed from azimuth 40° so the folded
// surfaces catch light. The bird faces right (the direction of sending).
const P = a.fitInto(
  [
    [-200, -120, 0], [420, -120, 0], [420, 300, 0], [-200, 300, 0],
    [100, -40, 80], [100, 160, 80], [340, 60, 40],
  ],
  REGION,
  { pad: 12, azimuth: 40 },
);

const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (pts, style) => k.dotsSvg(pts, style);
const depth = ([x, y, z = 0]) => k.depthOf([x, y, z], P);
const byDepth = (items, key = (i) => i) => [...items].sort((p, q) => depth(key(p)) - depth(key(q)));
const accent = (svg) => `<g class="ac-brand">${svg}</g>`;

// Tone map for folded paper: top faces get 'hi', undersides 'lo' or 'shade-1'.
// The kit's solidSvg handles the four-tone shading when we give it a solid.
function plane(pts, z, tone = "hi", inner = "") {
  const plan = { x: pts[0][0], y: pts[0][1], w: pts[1][0] - pts[0][0], d: pts[2][1] - pts[1][1], r: 0 };
  const paths = k.slabOf(plan, z, 0.6, P, 2);
  return S(paths, { tone, crease: "faint", flat: true, inner });
}

// A folded edge: two planes meeting at a hinge line. The upper gets 'hi',
// the lower gets 'lo' or 'mid' depending on light angle.
function fold(upper, lower, z, upperTone = "hi", lowerTone = "lo") {
  return plane(upper, z, upperTone) + plane(lower, z, lowerTone);
}

// ---------- Geometry: 7 planes ----------
// All coords in world space before projection.
// The bird faces +X. Head at right, tail at left.

// 1. Body core (central spine, top surface)
const BODY_TOP = [
  [100, 40, 0], [300, 20, 0], [300, 140, 0], [100, 160, 0],
];
// 2. Body underside (visible as a thin edge on the far side)
const BODY_BOTTOM = [
  [100, 160, 0], [300, 140, 0], [300, 20, 0], [100, 40, 0],
];

// 3. Left wing (folded down — underside catches less light)
const WING_L_TOP = [
  [80, 90, 0], [140, 40, 0], [260, 90, 0], [180, 140, 0],
];
const WING_L_BOTTOM = [
  [180, 140, 0], [260, 90, 0], [140, 40, 0], [80, 90, 0],
];

// 4. Right wing (folded up — top surface catches light)
const WING_R_TOP = [
  [140, 40, 0], [280, -20, 0], [360, 90, 0], [260, 90, 0],
];
const WING_R_BOTTOM = [
  [260, 90, 0], [360, 90, 0], [280, -20, 0], [140, 40, 0],
];

// 5. Tail (split into two feathers, each a folded plane)
const TAIL_L_TOP = [
  [60, 100, 0], [100, 160, 0], [80, 200, 0], [50, 180, 0],
];
const TAIL_L_BOTTOM = [
  [50, 180, 0], [80, 200, 0], [100, 160, 0], [60, 100, 0],
];
const TAIL_R_TOP = [
  [100, 40, 0], [60, 100, 0], [50, 180, 0], [80, 140, 0],
];
const TAIL_R_BOTTOM = [
  [80, 140, 0], [50, 180, 0], [60, 100, 0], [100, 40, 0],
];

// 6. Head (small folded triangle)
const HEAD_TOP = [
  [300, 20, 0], [360, 60, 0], [300, 100, 0],
];
const HEAD_BOTTOM = [
  [300, 100, 0], [360, 60, 0], [300, 20, 0],
];

// 7. Beak — a separate vermilion triangle on the head fold line
const BEAK_PLAN = [
  [360, 60, 0], [400, 55, 0], [360, 70, 0],
];

// ---------- Assemble in painter order (back to front) ----------
// The azimuth is 40° (viewer at +X, +Y), so surfaces facing -Y draw first.
const body = [
  // Tail feathers (furthest back)
  plane(TAIL_L_BOTTOM, 0, "lo"),
  plane(TAIL_L_TOP, 0, "mid"),
  plane(TAIL_R_BOTTOM, 0, "lo"),
  plane(TAIL_R_TOP, 0, "mid"),

  // Body underside (thin edge)
  plane(BODY_BOTTOM, 0, "lo"),

  // Wings — left wing folds down (underside visible), right folds up
  plane(WING_L_BOTTOM, 0, "lo"),
  plane(WING_L_TOP, 0, "mid"),
  plane(WING_R_BOTTOM, 0, "lo"),
  plane(WING_R_TOP, 0, "hi"),

  // Body top (central spine)
  plane(BODY_TOP, 0, "hi"),

  // Head
  plane(HEAD_BOTTOM, 0, "lo"),
  plane(HEAD_TOP, 0, "hi"),

  // Beak fold line — the only vermilion
  accent(plane(BEAK_PLAN, 0.6, "hi")),

  // A single eye dot (punched hole in the head top)
  D([at([320, 70, 0.8])], { size: 2.4, tone: "hi" }),
].join("");

const name = dark ? "origami-dove-dark" : "origami-dove";
const svg = a.assetSvg({
  width: W,
  height: H,
  label: "An origami dove folded from seven planes — head, body, two wings, two tail feathers, and a vermilion beak fold.",
  body,
  paper: PAPER,
  accents: { brand: BEAK },
  weight: 1.0,
  id: name,
});
writeFileSync(join(HERE, `${name}.svg`), svg);
writeFileSync(
  join(HERE, `${name}.html`),
  a.previewHtml({ title: name, svg, paper: PAPER, width: W, safe: SAFE }),
);
console.log(`wrote ${name}.svg (${(svg.length / 1024).toFixed(0)} KB)`);
