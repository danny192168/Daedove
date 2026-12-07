// App Icon 06: Negative Space (App Icon Version)
// Two shapes form a speech bubble; the dove IS the gap between them.
// Clean, conceptual, works at 16px. The "messenger" metaphor made graphic.
// Vermilion beak is the only colour.
//
//   node build.mjs           -> app-negative.svg      (light)
//   node build.mjs --dark    -> app-negative-dark.svg (dark)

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

function flatRect(cx, cy, w, h, r, z, tone = "hi") {
  const plan = { x: cx - w/2, y: cy - h/2, w, d: h, r };
  return S(k.slabOf(plan, z, 1, P, 3, 1), { tone, crease: "faint", flat: true });
}

function flatCircle(cx, cy, r, z, tone = "hi") {
  return S(k.cylinder(cx, cy, r, z, 1, P, 64), { tone, crease: "faint", flat: true });
}

// ============================================================
// NEGATIVE SPACE DOVE
// Two charcoal shapes form a rounded speech bubble
// The DOVE IS THE GAP between them
// Vermilion beak dot at the "head" of the gap
// ============================================================

const cx = 200;
const cy = 200;

// Left shape (bubble body)
const leftShape = flatRect(cx - 50, cy, 140, 200, 20, 0);

// Right shape (bubble body + tail)
const rightShape = flatRect(cx + 70, cy, 140, 200, { tl: 20, tr: 20, br: 20, bl: 20 }, 0);

// Tail of speech bubble (pointing down-center)
const tail = S(k.slabOf({ x: cx - 20, y: cy + 100, w: 40, d: 60, r: 0 }, 0, 1, P, 3, 1), { tone: "hi", crease: "faint", flat: true });

// The dove in negative space is implied by the 40px gap between left/right shapes
// We add a subtle vermilion beak at the top of the gap (the "head")
const beak = accent(flatRect(cx + 10, cy - 90, 10, 10, 2, 1));

// Eye in the negative space
const eye = accent(D([at([cx + 15, cy - 80, 2])], { size: 6, tone: "hi" }));

// Wing suggestion in the gap
const wingLine = accent(L(k.lineOnTop([cx - 10, cy - 40], [cx - 40, cy - 10], 0, P), { tone: "hi" }));

const bodySvg = [
  leftShape, rightShape, tail,
  beak, eye, wingLine,
].join("");

const name = dark ? "app-negative-dark" : "app-negative";
const svg = a.assetSvg({
  width: W,
  height: H,
  label: "Negative space dove — two shapes form a speech bubble; the dove flies in the 40px gap. Vermilion beak only colour.",
  body: bodySvg,
  paper: PAPER,
  accents: { brand: BEAK },
  weight: 1.2,
  id: name,
});
writeFileSync(join(HERE, `${name}.svg`), svg);
writeFileSync(join(HERE, `${name}.html`), a.previewHtml({ title: name, svg, paper: PAPER, width: W, safe: SAFE }));
console.log(`wrote ${name}.svg (${(svg.length / 1024).toFixed(0)} KB)`);