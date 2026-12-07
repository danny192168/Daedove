// App Icon 04: Envelope with Dove
// The core metaphor: a dove carrying an envelope (message).
// Envelope is the primary shape; dove perches on the flap.
// Vermilion wax seal on the envelope.
//
//   node build.mjs         -> app-envelope.svg      (light)
//   node build.mjs --dark  -> app-envelope-dark.svg (dark)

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
// ENVELOPE + DOVE
// Envelope = main shape (message)
// Dove perched on flap (delivering the message)
// Vermilion wax seal on envelope
// ============================================================

const cx = 200;
const cy = 200;

// Envelope body (rectangle with rounded corners)
const envelope = flatRect(cx, cy + 10, 180, 140, 8, 0);

// Envelope flap (triangle-ish top)
const flap = S(k.slabOf({ x: cx - 90, y: cy - 60, w: 180, d: 80, r: 0 }, 0, 1, P, 3, 1), { tone: "hi", crease: "faint", flat: true });

// Flap fold line
const foldLine = L(k.lineOnTop([cx - 80, cy - 10], [cx + 80, cy - 10], 0, P), { tone: "mid" });

// Dove perched on flap (simplified, small)
const doveBody = flatCircle(cx, cy - 40, 22, 1);
const doveHead = flatCircle(cx + 28, cy - 55, 14, 1);
const doveBeak = accent(flatRect(cx + 42, cy - 53, 10, 8, 1, 1.5));
const doveTail = flatRect(cx - 28, cy - 35, 14, 22, 3, 1);

// Wax seal on envelope (vermilion circle with cross)
const seal = accent(flatCircle(cx + 50, cy + 40, 18, 2));
const sealCross = accent(L(k.lineOnTop([cx + 50, cy + 30], [cx + 50, cy + 50], 2.5, P), { tone: "lit" }));
const sealCross2 = accent(L(k.lineOnTop([cx + 40, cy + 40], [cx + 60, cy + 40], 2.5, P), { tone: "lit" }));

// Dove eye
const doveEye = D([at([cx + 24, cy - 52, 2])], { size: 6, tone: "hi" });

const bodySvg = [
  envelope,
  flap,
  foldLine,
  doveBody,
  doveHead,
  doveTail,
  doveBeak,
  doveEye,
  seal,
  sealCross,
  sealCross2,
].join("");

const name = dark ? "app-envelope-dark" : "app-envelope";
const svg = a.assetSvg({
  width: W,
  height: H,
  label: "Envelope with dove perched on flap — message delivery metaphor. Vermilion wax seal on envelope.",
  body: bodySvg,
  paper: PAPER,
  accents: { brand: BEAK },
  weight: 1.2,
  id: name,
});
writeFileSync(join(HERE, `${name}.svg`), svg);
writeFileSync(join(HERE, `${name}.html`), a.previewHtml({ title: name, svg, paper: PAPER, width: W, safe: SAFE }));
console.log(`wrote ${name}.svg (${(svg.length / 1024).toFixed(0)} KB)`);