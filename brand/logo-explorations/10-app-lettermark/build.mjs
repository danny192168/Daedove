// App Icon 02: Lettermark "D" with Integrated Dove
// The letter D forms the dove — stem = body, counter = wing, beak at top right.
// Clean, ownable, works as monogram.
//
//   node build.mjs          -> app-lettermark.svg      (light)
//   node build.mjs --dark   -> app-lettermark-dark.svg (dark)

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
// LETTERMARK: D with dove inside
// Stem = body, bowl = wing, beak at top right of stem
// ============================================================

const cx = 200;
const cy = 200;
const stemW = 64;
const bowlR = 100;

// Stem (vertical bar of D) - this is the dove's body
const stem = flatRect(cx - 80, cy, stemW, 240, { tl: 8, tr: 0, br: 0, bl: 8 }, 0);

// Bowl (curved part of D) - this is the wing
const bowl = S(k.slabOf({ x: cx - 80 + stemW, y: cy - 120, w: bowlR, d: 240, r: 0 }, 0, 1, P, 3, 1), { tone: "hi", crease: "faint", flat: true });

// Counter (hole in D) - negative space wing shape
// We don't draw it; it's the paper color

// Head at top of stem
const head = flatCircle(cx - 80 + stemW/2, cy - 130, 38, 0);

// Beak - vermilion accent at top right of head
const beak = accent(flatRect(cx - 80 + stemW/2 + 30, cy - 140, 16, 12, 2, 0.5));

// Eye
const eye = D([at([cx - 80 + stemW/2 + 10, cy - 135, 1])], { size: 8, tone: "hi" });

// Tail feathers at bottom of stem
const tail1 = flatRect(cx - 80 + 4, cy + 115, 18, 30, 3, 0);
const tail2 = flatRect(cx - 80 + stemW/2, cy + 110, 22, 35, 3, 0);
const tail3 = flatRect(cx - 80 + stemW - 22, cy + 115, 18, 30, 3, 0);

const bodySvg = [
  tail1, tail2, tail3,
  stem,
  bowl,
  head,
  beak,
].join("");

const name = dark ? "app-lettermark-dark" : "app-lettermark";
const svg = a.assetSvg({
  width: W,
  height: H,
  label: "Lettermark D with integrated dove — stem is body, bowl is wing, vermilion beak at top.",
  body: bodySvg,
  paper: PAPER,
  accents: { brand: BEAK },
  weight: 1.2,
  id: name,
});
writeFileSync(join(HERE, `${name}.svg`), svg);
writeFileSync(join(HERE, `${name}.html`), a.previewHtml({ title: name, svg, paper: PAPER, width: W, safe: SAFE }));
console.log(`wrote ${name}.svg (${(svg.length / 1024).toFixed(0)} KB)`);