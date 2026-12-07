// Logo 06: Negative space dove
// The dove exists ONLY in the negative space between two shapes.
// Two charcoal rectangles form a speech bubble; the dove flies in the gap.
// Vermilion beak is the only colour.
//
//   node build.mjs             -> negative-dove.svg      (light)
//   node build.mjs --dark      -> negative-dove-dark.svg (dark)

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
const REGION = { x: 128, y: 128, w: 768, h: 768 };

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

function flatRect(cx, cy, w, h, r, z, tone = "hi") {
  const plan = { x: cx - w/2, y: cy - h/2, w, d: h, r };
  return S(k.slabOf(plan, z, 1, P, 3, 1), { tone, crease: "faint", flat: true });
}

function flatCircle(cx, cy, r, z, tone = "hi") {
  return S(k.cylinder(cx, cy, r, z, 1, P, 48), { tone, crease: "faint", flat: true });
}

// Two large charcoal shapes forming a speech bubble
// Left shape
const leftShape = flatRect(140, 200, 160, 300, 8, 0);
// Right shape (with tail)
const rightShape = flatRect(300, 200, 160, 300, { tl: 8, tr: 8, br: 8, bl: 8 }, 0);
// Tail of speech bubble
const tail = S(k.slabOf({ x: 260, y: 420, w: 80, d: 80, r: 0 }, 0, 1, P, 3, 1), { tone: "hi", crease: "faint", flat: true });

// The dove in negative space is implied by the gap between shapes
// We add a subtle vermilion beak at the "head" position in the gap
const beak = accent(flatRect(200, 180, 12, 10, 2, 1));

// Eye dot in the negative space
const eye = accent(D([at([206, 190, 4])], { size: 6, tone: "hi" }));

// Small accent line suggesting wing in the gap
const wingLine = accent(L(k.lineOnTop([200, 220], [170, 250], 0, P), { tone: "hi" }));

const bodySvg = [
  leftShape, rightShape, tail,
  beak, eye, wingLine,
].join("");

const name = dark ? "negative-dove-dark" : "negative-dove";
const svg = a.assetSvg({
  width: W,
  height: H,
  label: "Negative space dove — two charcoal shapes form a speech bubble; the dove flies in the gap with vermilion beak.",
  body: bodySvg,
  paper: PAPER,
  accents: { brand: BEAK },
  weight: 1.2,
  id: name,
});
writeFileSync(join(HERE, `${name}.svg`), svg);
writeFileSync(join(HERE, `${name}.html`), a.previewHtml({ title: name, svg, paper: PAPER, width: W, safe: SAFE }));
console.log(`wrote ${name}.svg (${(svg.length / 1024).toFixed(0)} KB)`);