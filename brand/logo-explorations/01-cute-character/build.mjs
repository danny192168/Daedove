// Logo 01: Cute character dove
// A friendly, approachable dove with personality. Rounded forms, expressive eye,
// tiny feet, vermilion beak. Works as app icon, mascot, sticker.
//
//   node build.mjs         -> cute-dove.svg      (light)
//   node build.mjs --dark  -> cute-dove-dark.svg (dark)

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
const REGION = { x: 100, y: 80, w: 824, h: 864 };

// Soft, rounded forms — no sharp corners. Viewed straight on with slight tilt.
const P = a.fitInto(
  [
    [0, 0, 0], [400, 0, 0], [400, 400, 0], [0, 400, 0],
    [200, 120, -60], [200, 280, 40],
  ],
  REGION,
  { pad: 16, azimuth: 15 },
);

const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (pts, style) => k.dotsSvg(pts, style);
const accent = (svg) => `<g class="ac-brand">${svg}</g>`;

// Rounded rectangle helper
function roundedRect(cx, cy, w, h, r, z, tone = "hi") {
  const plan = { x: cx - w/2, y: cy - h/2, w, d: h, r };
  return S(k.slabOf(plan, z, 1, P, 3, 0.8), { tone, crease: "faint", flat: true });
}

// Circle helper
function circle(cx, cy, r, z, tone = "hi") {
  return S(k.cylinder(cx, cy, r, z, 1, P, 40), { tone, crease: "faint" });
}

// ---------- Build the cute dove ----------
// Body: large rounded blob
const body = S(k.slabOf({ x: 80, y: 140, w: 240, d: 200, r: 60 }, 0, 1, P, 3, 1), { tone: "hi", crease: "faint" });

// Head: smaller rounded blob on top
const head = S(k.slabOf({ x: 120, y: 40, w: 160, d: 160, r: 50 }, 20, 1, P, 3, 1), { tone: "hi", crease: "faint" });

// Wing: tucked against body, curved
const wing = S(k.slabOf({ x: 40, y: 180, w: 100, d: 140, r: 30 }, 5, 1, P, 3, 0.8), { tone: "mid", crease: "faint" });

// Tail feathers: three soft rounded shapes
const tail1 = S(k.slabOf({ x: 100, y: 320, w: 40, d: 50, r: 15 }, 2, 1, P, 3, 0.8), { tone: "mid", crease: "faint" });
const tail2 = S(k.slabOf({ x: 180, y: 310, w: 50, d: 60, r: 20 }, 2, 1, P, 3, 0.8), { tone: "hi", crease: "faint" });
const tail3 = S(k.slabOf({ x: 260, y: 320, w: 40, d: 50, r: 15 }, 2, 1, P, 3, 0.8), { tone: "mid", crease: "faint" });

// Eye: large, expressive, with highlight
const eyeWhite = S(k.cylinder(180, 100, 28, 22, 1, P, 40), { tone: "hi", crease: "faint" });
const eyePupil = S(k.cylinder(185, 102, 14, 23, 1, P, 40), { tone: "lo" });
const eyeHighlight = S(k.cylinder(175, 95, 5, 24, 0.5, P, 20), { tone: "lit" });

// Cheek blush: subtle warmth
const cheek = S(k.cylinder(250, 130, 18, 23, 0.5, P, 30), { tone: "lo", crease: "none", flat: true });

// Beak: vermilion, small triangle
const beak = accent(S(k.slabOf({ x: 190, y: 150, w: 28, d: 18, r: 4 }, 23, 1, P, 3, 0.5), { tone: "hi", crease: "faint", flat: true }));

// Tiny feet
const foot1 = S(k.cylinder(150, 335, 10, 0, 1, P, 20), { tone: "lo" });
const foot2 = S(k.cylinder(210, 335, 10, 0, 1, P, 20), { tone: "lo" });

const bodySvg = [
  tail1, tail2, tail3,
  wing,
  body,
  head,
  eyeWhite, eyePupil, eyeHighlight,
  cheek,
  beak,
  foot1, foot2,
].join("");

const name = dark ? "cute-dove-dark" : "cute-dove";
const svg = a.assetSvg({
  width: W,
  height: H,
  label: "A cute, friendly dove with rounded forms, big expressive eye, tiny feet, and a vermilion beak.",
  body: bodySvg,
  paper: PAPER,
  accents: { brand: BEAK },
  weight: 1.0,
  id: name,
});
writeFileSync(join(HERE, `${name}.svg`), svg);
writeFileSync(join(HERE, `${name}.html`), a.previewHtml({ title: name, svg, paper: PAPER, width: W, safe: SAFE }));
console.log(`wrote ${name}.svg (${(svg.length / 1024).toFixed(0)} KB)`);