// Logo 05: Typographic dove (Daedove wordmark with integrated dove)
// The dove lives inside the letterforms: o = envelope, d/v = wings,
// e counter = eye. Vermilion on the o (seal) and beak of d.
//
//   node build.mjs         -> typographic-dove.svg      (light)
//   node build.mjs --dark  -> typographic-dove-dark.svg (dark)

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
const REGION = { x: 80, y: 200, w: 864, h: 500 };

// Flat, no perspective — this is a wordmark
const P = a.fitInto(
  [[0, 0, 0], [900, 0, 0], [900, 400, 0], [0, 400, 0]],
  REGION,
  { pad: 0, azimuth: 0 },
);

const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (pts, style) => k.dotsSvg(pts, style);
const accent = (svg) => `<g class="ac-brand">${svg}</g>`;

// Build letterforms as geometric shapes (Excon-inspired)
function flatRect(cx, cy, w, h, r, z, tone = "hi") {
  const plan = { x: cx - w/2, y: cy - h/2, w, d: h, r };
  return S(k.slabOf(plan, z, 1, P, 3, 1), { tone, crease: "faint", flat: true });
}
function flatCircle(cx, cy, r, z, tone = "hi") {
  return S(k.cylinder(cx, cy, r, z, 1, P, 48), { tone, crease: "faint", flat: true });
}

// Letter spacing and metrics
const BASE = 100;
const XH = 180;
const CAP = 280;
const W_STEM = 36;
const W_BOWL = 72;
let x = 100;

// D - vertical stem + bowl, dove wing in the counter
const dStem = flatRect(x + W_STEM/2, BASE + XH/2, W_STEM, XH, 4, 0);
const dBowl = flatRect(x + W_STEM + W_BOWL/2, BASE + XH/2, W_BOWL, XH, { tl: 0, tr: W_BOWL, br: W_BOWL, bl: 0 }, 0);
const dWing = S(k.slabOf({ x: x + W_STEM + 8, y: BASE + 20, w: W_BOWL - 16, d: XH - 40, r: 0 }, 0.5, 1, P, 3, 1), { tone: "mid", crease: "faint", flat: true });
x += W_STEM + W_BOWL + 16;

// A - two diagonals + crossbar (simplified as triangle)
const aShape = S(k.slabOf({ x: x, y: BASE, w: W_BOWL, d: XH, r: 0 }, 0, 1, P, 3, 1), { tone: "hi", crease: "faint", flat: true });
const aCounter = S(k.slabOf({ x: x + 10, y: BASE + 10, w: W_BOWL - 20, d: XH - 80, r: 0 }, 1, 1, P, 3, 1), { tone: "paper", crease: "none", flat: true });
x += W_BOWL + 16;

// E - stem + three bars
const eStem = flatRect(x + W_STEM/2, BASE + XH/2, W_STEM, XH, 4, 0);
const eTop = flatRect(x + W_STEM + 40, BASE + 20, W_BOWL - 10, 24, 2, 0);
const eMid = flatRect(x + W_STEM + 40, BASE + XH/2 - 12, W_BOWL - 10, 24, 2, 0);
const eBot = flatRect(x + W_STEM + 40, BASE + XH - 44, W_BOWL - 10, 24, 2, 0);
x += W_STEM + W_BOWL + 16;

// D (second) - same as first
const d2Stem = flatRect(x + W_STEM/2, BASE + XH/2, W_STEM, XH, 4, 0);
const d2Bowl = flatRect(x + W_STEM + W_BOWL/2, BASE + XH/2, W_BOWL, XH, { tl: 0, tr: W_BOWL, br: W_BOWL, bl: 0 }, 0);
const d2Wing = S(k.slabOf({ x: x + W_STEM + 8, y: BASE + 20, w: W_BOWL - 16, d: XH - 40, r: 0 }, 0.5, 1, P, 3, 1), { tone: "mid", crease: "faint", flat: true });
x += W_STEM + W_BOWL + 16;

// O - envelope shape with vermilion seal
const oOuter = flatCircle(x + W_BOWL/2, BASE + XH/2, W_BOWL/2 + 4, 0);
const oInner = flatCircle(x + W_BOWL/2, BASE + XH/2, W_BOWL/2 - 12, 0, "paper");
const oFlap = S(k.slabOf({ x: x - 10, y: BASE - 10, w: W_BOWL/2 + 20, d: XH/2 + 20, r: 0 }, 0.5, 1, P, 3, 1), { tone: "lo", crease: "faint", flat: true });
const oSeal = accent(flatCircle(x + W_BOWL/2 + 30, BASE + XH/2 - 30, 16, 1));
x += W_BOWL + 16;

// V - wings spread, dove in negative space
const vLeft = S(k.slabOf({ x: x, y: BASE, w: W_BOWL/2, d: XH, r: 0 }, 0, 1, P, 3, 1), { tone: "hi", crease: "faint", flat: true });
const vRight = S(k.slabOf({ x: x + W_BOWL/2, y: BASE, w: W_BOWL/2, d: XH, r: 0 }, 0, 1, P, 3, 1), { tone: "hi", crease: "faint", flat: true });
const vDove = S(k.slabOf({ x: x + W_BOWL/2 - 20, y: BASE + 60, w: 40, d: 80, r: 0 }, 1, 1, P, 3, 1), { tone: "paper", crease: "none", flat: true });
x += W_BOWL + 16;

// E (third)
const e3Stem = flatRect(x + W_STEM/2, BASE + XH/2, W_STEM, XH, 4, 0);
const e3Top = flatRect(x + W_STEM + 40, BASE + 20, W_BOWL - 10, 24, 2, 0);
const e3Mid = flatRect(x + W_STEM + 40, BASE + XH/2 - 12, W_BOWL - 10, 24, 2, 0);
const e3Bot = flatRect(x + W_STEM + 40, BASE + XH - 44, W_BOWL - 10, 24, 2, 0);

// Beak accent on first D
const beak = accent(flatRect(100 + W_STEM + W_BOWL - 8, BASE + 10, 16, 10, 2, 1));

const bodySvg = [
  dStem, dBowl, dWing,
  aShape, aCounter,
  eStem, eTop, eMid, eBot,
  d2Stem, d2Bowl, d2Wing,
  oOuter, oInner, oFlap, oSeal,
  vLeft, vRight, vDove,
  e3Stem, e3Top, e3Mid, e3Bot,
  beak,
].join("");

const name = dark ? "typographic-dove-dark" : "typographic-dove";
const svg = a.assetSvg({
  width: W,
  height: H,
  label: "Daedove wordmark with dove integrated — d/v wings, o as envelope with vermilion seal, e as bars.",
  body: bodySvg,
  paper: PAPER,
  accents: { brand: BEAK },
  weight: 1.2,
  id: name,
});
writeFileSync(join(HERE, `${name}.svg`), svg);
writeFileSync(join(HERE, `${name}.html`), a.previewHtml({ title: name, svg, paper: PAPER, width: W, safe: SAFE }));
console.log(`wrote ${name}.svg (${(svg.length / 1024).toFixed(0)} KB)`);