// Logo 04: Refined origami dove
// The origami dove from the hero, refined as a logo mark.
// Cleaner folds, stronger silhouette, works at 32px.
// Vermilion beak fold is the signature.
//
//   node build.mjs           -> origami-dove-logo.svg      (light)
//   node build.mjs --dark    -> origami-dove-logo-dark.svg (dark)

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
const REGION = { x: 80, y: 80, w: 864, h: 864 };

// Slight isometric view to show the folds
const P = a.fitInto(
  [
    [0, 0, 0], [400, 0, 0], [400, 400, 0], [0, 400, 0],
    [180, 180, 120],
  ],
  REGION,
  { pad: 16, azimuth: 30 },
);

const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (pts, style) => k.dotsSvg(pts, style);
const accent = (svg) => `<g class="ac-brand">${svg}</g>`;

// Planes with clean, sharp folds
function plane(pts, z, tone = "hi") {
  const plan = { x: pts[0][0], y: pts[0][1], w: pts[1][0] - pts[0][0], d: pts[2][1] - pts[1][1], r: 0 };
  return S(k.slabOf(plan, z, 0.8, P, 2), { tone, crease: "faint", flat: true });
}

function fold(upper, lower, z, upperTone = "hi", lowerTone = "lo") {
  return plane(upper, z, upperTone) + plane(lower, z, lowerTone);
}

// ---------- 5 clean planes ----------
// Body core (diamond-ish)
const BODY = [
  [140, 200, 0], [260, 160, 0], [260, 300, 0], [140, 240, 0],
];
// Left wing (folded down)
const WING_L = [
  [60, 160, 0], [140, 200, 0], [140, 300, 0], [60, 260, 0],
];
// Right wing (folded up)
const WING_R = [
  [260, 160, 0], [340, 120, 0], [340, 220, 0], [260, 260, 0],
];
// Tail (split)
const TAIL_L = [
  [100, 240, 0], [140, 240, 0], [120, 340, 0], [80, 320, 0],
];
const TAIL_R = [
  [260, 240, 0], [220, 240, 0], [240, 340, 0], [280, 320, 0],
];
// Head
const HEAD = [
  [260, 100, 0], [320, 140, 0], [320, 220, 0], [260, 180, 0],
];
// Beak fold
const BEAK_PLAN = [
  [320, 140, 0], [380, 150, 0], [320, 160, 0],
];

const bodySvg = [
  plane(TAIL_L, 0, "lo"),
  plane(TAIL_R, 0, "lo"),
  plane(BODY, 0, "mid"),
  plane(WING_L, 0, "lo"),
  plane(WING_R, 0, "hi"),
  plane(HEAD, 0, "hi"),
  accent(plane(BEAK_PLAN, 0.8, "hi")),
  D([at([290, 180, 1])], { size: 3, tone: "hi" }),
].join("");

const name = dark ? "origami-dove-logo-dark" : "origami-dove-logo";
const svg = a.assetSvg({
  width: W,
  height: H,
  label: "A refined origami dove logo — five clean folded planes with a vermilion beak fold.",
  body: bodySvg,
  paper: PAPER,
  accents: { brand: BEAK },
  weight: 1.0,
  id: name,
});
writeFileSync(join(HERE, `${name}.svg`), svg);
writeFileSync(join(HERE, `${name}.html`), a.previewHtml({ title: name, svg, paper: PAPER, width: W, safe: SAFE }));
console.log(`wrote ${name}.svg (${(svg.length / 1024).toFixed(0)} KB)`);