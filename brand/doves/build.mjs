// Daedove hero graphic — "one letter, two people".
// Two doves facing each other with a single envelope between their beaks.
// Built from the same geometry as the app icon and the site mark, with a
// letterpress-style offset impression and one slow breath on the envelope.
//
//   node build.mjs         -> doves.svg        (light page)
//   node build.mjs --dark  -> doves-dark.svg   (dark page)

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { BODY, WING, BEAK, EYE } from "../dove.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const dark = process.argv.includes("--dark");
const W = 1200;
const H = 640;
const id = dark ? "doves-dark" : "doves";

const ink = dark ? "#F4F0E6" : "#1B1A18";
const second = dark ? "#8A8276" : "#A8A197";
const beak = dark ? "#E8654E" : "#C63624";

function bird(x, y, scale, color, beakColor, maskId) {
  const flip = scale < 0;
  const t = `translate(${x} ${y}) scale(${scale} ${Math.abs(scale)})`;
  return `<g transform="${t}">
    <defs><mask id="${maskId}" maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="6144" height="6144">
      <rect x="-2000" y="-2000" width="6144" height="6144" fill="#fff"/>
      <circle cx="${EYE.cx}" cy="${EYE.cy}" r="${EYE.r}" fill="#000"/>
    </mask></defs>
    <g mask="url(#${maskId})">
      <path d="${BODY}" fill="${color}"/>
      <path d="${WING}" fill="${color}"/>
      <path d="${BEAK}" fill="${beakColor}"/>
    </g>
  </g>`;
}

// The sheet: a folded rectangle in the face plane with a vermilion wax seal.
function letter() {
  const x = 560;
  const y = 268;
  const w = 118;
  const h = 74;
  const foldX = x + w / 2;
  const foldY = y + h * 0.56;
  return `<g class="letter">
    <path d="M${x - 3} ${y + 5}L${x + w + 3} ${y + 5}L${x + w + 6} ${y + h + 7}L${x - 6} ${y + h + 7}Z" fill="${dark ? "#2E2B25" : "#D3CBBA"}" opacity="0.55"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${dark ? "#25231F" : "#F4F0E6"}"/>
    <path d="M${x + 2} ${y + 2}L${foldX} ${y + h * 0.6}L${x + w - 2} ${y + 2}" fill="none" stroke="${second}" stroke-width="1.6"/>
    <path d="M${x + 2} ${y + h - 2}L${foldX} ${y + h * 0.52}L${x + w - 2} ${y + h - 2}" fill="none" stroke="${second}" stroke-width="1.6"/>
    <circle cx="${foldX}" cy="${foldY}" r="10" fill="${beak}"/>
    <circle cx="${foldX}" cy="${foldY}" r="6" fill="none" stroke="${dark ? "#1B1A18" : "#FFFFFF"}" stroke-width="1.2" opacity="0.7"/>
    <path d="M${foldX - 3} ${foldY}L${foldX + 3} ${foldY}" stroke="${dark ? "#1B1A18" : "#FFFFFF"}" stroke-width="1.2" opacity="0.7"/>
  </g>`;
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Two doves facing each other with one sealed letter between them" id="${id}">
  <title>Two doves with one letter</title>
  <style>
    #${id} .letter { animation: dd-breathe 6800ms cubic-bezier(.22,1,.36,1) infinite; transform-box: fill-box; transform-origin: center; }
    #${id} .bird-a { animation: dd-drift 9000ms ease-in-out infinite; }
    @keyframes dd-breathe { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
    @keyframes dd-drift { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
    @media (prefers-reduced-motion: reduce) { #${id} .letter, #${id} .bird-a { animation: none; } }
  </style>
  <g class="bird-a" opacity="0.9">${bird(1084, 122, -0.42, second, second, `${id}-eye-b`)}</g>
  <g opacity="0.16">${bird(114, 101, 0.46, beak, beak, `${id}-eye-print`)}</g>
  <g>${bird(108, 94, 0.46, ink, beak, `${id}-eye-a`)}</g>
  ${letter()}
</svg>`;

writeFileSync(join(HERE, `${id}.svg`), svg);
writeFileSync(
  join(HERE, `${id}.html`),
  `<!doctype html><html><head><meta charset="utf-8"><title>${id}</title><style>body{margin:0;background:${dark ? "#1B1A18" : "#F4F0E6"};display:grid;place-items:center;min-height:100vh}img{width:1200px;max-width:100%}</style></head><body><img src="${id}.svg" alt=""></body></html>`,
);
console.log(`wrote ${id}.svg (${(svg.length / 1024).toFixed(0)} KB)`);
