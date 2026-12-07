// Logo 07: Single-line dove
// One continuous stroke draws the entire dove — beak to tail.
// Animated: the line draws itself on load (stroke-dashoffset).
// Vermilion dot at the beak/eye.
//
//   node build.mjs           -> line-dove.svg      (light)
//   node build.mjs --dark    -> line-dove-dark.svg (dark)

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
const REGION = { x: 64, y: 64, w: 896, h: 896 };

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

// Single continuous line path for the dove
// Start at beak → head → back → wing → tail → belly → back to beak
const dovePath = `
M350 120
C370 110 390 115 400 135
C410 155 415 180 410 200
C405 220 390 235 370 240
C350 245 330 240 310 220
C290 195 285 160 300 140
C315 85 280 90 260 130
C240 170 210 220 200 260
C160 300 130 320 100 310
C70 300 50 260 50 220
C50 180 80 150 120 130
C160 110 200 100 240 110
C280 110 310 115 330 125
Z
`;

const lineWeight = 8;
const lineLength = 2400; // approximate for animation

const lineSvg = L(dovePath, { 
  tone: "hi", 
  free: true,
  className: "dove-line"
});

// Vermilion dot at beak
const beakDot = accent(D([at([350, 120, 4])], { size: 10, tone: "hi" }));

// Eye dot
const eyeDot = accent(D([at([380, 135, 4])], { size: 6, tone: "hi" }));

const bodySvg = `${lineSvg}${beakDot}${eyeDot}
<style>
@keyframes drawLine {
  from { stroke-dashoffset: ${lineLength}; }
  to { stroke-dashoffset: 0; }
}
#${dark ? "line-dove-dark" : "line-dove"} .dove-line path {
  stroke-dasharray: ${lineLength};
  stroke-dashoffset: ${lineLength};
  animation: drawLine 2000ms cubic-bezier(0.22,1,0.36,1) forwards;
}
@media (prefers-reduced-motion: reduce) {
  #${dark ? "line-dove-dark" : "line-dove"} .dove-line path {
    animation: none;
    stroke-dashoffset: 0;
  }
}
</style>`;

const name = dark ? "line-dove-dark" : "line-dove";
const svg = a.assetSvg({
  width: W,
  height: H,
  label: "A single continuous line drawing a dove — animated to draw itself on load. Vermilion beak and eye.",
  body: bodySvg,
  paper: PAPER,
  accents: { brand: BEAK },
  weight: 1.0,
  id: name,
  css: `.dove-line path { stroke: var(--anatomy-hi); stroke-width: ${lineWeight}; fill: none; stroke-linecap: round; stroke-linejoin: round; }`
});
writeFileSync(join(HERE, `${name}.svg`), svg);
writeFileSync(join(HERE, `${name}.html`), a.previewHtml({ title: name, svg, paper: PAPER, width: W, safe: SAFE }));
console.log(`wrote ${name}.svg (${(svg.length / 1024).toFixed(0)} KB)`);