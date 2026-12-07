// Logo 03: Heraldic silhouette dove
// Classic peace-dove silhouette — timeless, recognizable at any size.
// Single solid shape, wings spread, olive branch optional.
// Vermilion only as the eye dot.
//
//   node build.mjs          -> heraldic-dove.svg      (light)
//   node build.mjs --dark   -> heraldic-dove-dark.svg (dark)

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
const REGION = { x: 48, y: 48, w: 928, h: 928 };

// Flat frontal view for maximum readability at small sizes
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

// Build the dove as a single compound path using slabOf with r=0
// We'll construct it from overlapping simple shapes drawn in painter order

// Wings: two large curved shapes
const leftWing = S(k.slabOf({ x: 20, y: 80, w: 160, d: 280, r: 0 }, 0, 1, P, 3, 1), { tone: "hi", crease: "faint", flat: true });
const rightWing = S(k.slabOf({ x: 220, y: 80, w: 160, d: 280, r: 0 }, 0, 1, P, 3, 1), { tone: "hi", crease: "faint", flat: true });

// Body: central oval
const body = S(k.slabOf({ x: 140, y: 160, w: 120, d: 220, r: 0 }, 0, 1, P, 3, 1), { tone: "hi", crease: "faint", flat: true });

// Head: circle
const head = S(k.slabOf({ x: 160, y: 40, w: 80, d: 80, r: 0 }, 0, 1, P, 3, 1), { tone: "hi", crease: "faint", flat: true });

// Beak: small triangle
const beak = S(k.slabOf({ x: 190, y: 90, w: 20, d: 25, r: 0 }, 0, 1, P, 3, 1), { tone: "hi", crease: "faint", flat: true });

// Tail: fan shape
const tail = S(k.slabOf({ x: 160, y: 340, w: 80, d: 50, r: 0 }, 0, 1, P, 3, 1), { tone: "hi", crease: "faint", flat: true });

// Eye: vermilion dot
const eye = accent(D([at([185, 65, 4])], { size: 8, tone: "hi" }));

// Olive branch (optional subtle detail)
const branch = L(k.lineOnTop([100, 380], [300, 380], 0, P), { tone: "mid" });
const leaf1 = S(k.slabOf({ x: 110, y: 365, w: 30, d: 10, r: 5 }, 0, 1, P, 3, 1), { tone: "lo", crease: "none", flat: true });
const leaf2 = S(k.slabOf({ x: 180, y: 365, w: 30, d: 10, r: 5 }, 0, 1, P, 3, 1), { tone: "lo", crease: "none", flat: true });
const leaf3 = S(k.slabOf({ x: 250, y: 365, w: 30, d: 10, r: 5 }, 0, 1, P, 3, 1), { tone: "lo", crease: "none", flat: true });

const bodySvg = [
  leftWing, rightWing,
  tail,
  body,
  head,
  beak,
  eye,
  branch, leaf1, leaf2, leaf3,
].join("");

const name = dark ? "heraldic-dove-dark" : "heraldic-dove";
const svg = a.assetSvg({
  width: W,
  height: H,
  label: "A classic heraldic dove silhouette with spread wings, olive branch, and vermilion eye.",
  body: bodySvg,
  paper: PAPER,
  accents: { brand: BEAK },
  weight: 1.0,
  id: name,
});
writeFileSync(join(HERE, `${name}.svg`), svg);
writeFileSync(join(HERE, `${name}.html`), a.previewHtml({ title: name, svg, paper: PAPER, width: W, safe: SAFE }));
console.log(`wrote ${name}.svg (${(svg.length / 1024).toFixed(0)} KB)`);