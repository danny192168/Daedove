// Daedove hero asset — "one letter, one person".
// A small brass-and-walnut desk letterbox on a plinth. One envelope rests in
// the slot with a vermilion wax seal; a brass bell stands behind it. The art
// occupies the right of a 1200x640 canvas so the headline owns the left.
//
//   node build.mjs          -> dove-post.svg + dove-post.html  (bone paper)
//   node build.mjs --dark   -> dove-post-dark.svg + preview    (charcoal paper)

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../.agents/skills/anatomy-asset/kit/iso-kit.mjs";
import * as a from "../../.agents/skills/anatomy-asset/kit/asset.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const dark = process.argv.includes("--dark");
const PAPER = dark ? "#1B1A18" : "#F4F0E6";
const BRAND = "#D8432F";
const BRASS = dark ? "#B08F52" : "#A88649";
const WALNUT = dark ? "#7A563C" : "#72513A";
const W = 1200;
const H = 640;
// The headline is its own grid column on the page, so the whole canvas is the
// art region — no reserved safe zone is needed inside the SVG.
const SAFE = { x: 0, y: 0, w: 0, h: 0 };
const REGION = { x: 20, y: 20, w: W - 40, h: H - 40 };

// ---------- world ----------
const PLINTH = { x: -156, y: -86, w: 312, d: 172, r: 5 };
const CASE = { x: -138, y: -68, w: 276, d: 136, r: 4 };
const LID = { x: -146, y: -76, w: 292, d: 152, r: 5 };
const SLOT = { x: -74, y: -22, w: 158, d: 13, r: 2 };
const ENV = { x: -60, y: 6, w: 116, d: 68, r: 2 };
const FOOT_H = 7;
const CASE_Z = 52;
const LID_Z = CASE_Z + 1;
const TOP = LID_Z + 7;

const P = a.fitInto(
  [...k.boxCorners(PLINTH, -FOOT_H, 0), ...k.boxCorners(LID, -FOOT_H, TOP + 24), [116, -48, TOP + 26]],
  REGION,
  { pad: 9, azimuth: 58 },
);

const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (pts, style) => k.dotsSvg(pts, style);
const depth = ([x, y, z = 0]) => k.depthOf([x, y, z], P);
const byDepth = (items, key = (i) => i) => [...items].sort((p, q) => depth(key(p)) - depth(key(q)));
const wear = (name, svg) => `<g class="ac-${name}">${svg}</g>`;

// ---------- base: walnut plinth on rubber feet ----------
function base() {
  const out = [`<path class="iso-halo" d="${k.haloOf(k.insetPlan(PLINTH, -8), -FOOT_H, 3, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLINTH, 22))) {
    out.push(S(k.cylinder(x, y, 8, -FOOT_H, 1.4, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 6.2, -FOOT_H + 1.4, FOOT_H - 1.4, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLINTH, 0, 6, P, 5, 1), { tone: "mid" }));
  const screws = k.corners(PLINTH, 9);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2, 6, P, 14)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 6])), { size: 0.45 }));
  return wear("walnut", out.join(""));
}

// ---------- case: brass body, side cheeks, front rule ----------
function caseBody() {
  const out = [];
  out.push(S(k.slabOf(CASE, 6, CASE_Z - 6, P, 4, 1.2), { tone: "mid" }));
  const front = { x: CASE.x + 10, y: CASE.y + CASE.d - 9, w: CASE.w - 20, d: 2.6, r: 1.2 };
  out.push(S(k.slabOf(front, CASE_Z, 0.5, P, 2), { tone: "lo", crease: "none" }));
  for (const x of [CASE.x - 5, CASE.x + CASE.w - 7]) {
    const cheek = { x, y: CASE.y - 3, w: 12, d: CASE.d + 6, r: 3 };
    out.push(S(k.slabOf(cheek, 6, CASE_Z - 4, P, 3, 0.7), { tone: "lo" }));
  }
  return wear("brass", out.join(""));
}

// ---------- lid + the one slot ----------
function lid() {
  const brass = [];
  brass.push(S(k.slabOf(LID, CASE_Z, LID_Z - CASE_Z + 7, P, 5, 1.1), { tone: "mid" }));
  const slot = [];
  slot.push(S(k.slabOf(SLOT, TOP - 0.4, 0.6, P, 2), { tone: "lo", crease: "none", flat: true }));
  for (const y of [SLOT.y - 3.5, SLOT.y + SLOT.d + 0.5]) {
    const lip = { x: SLOT.x - 3, y, w: SLOT.w + 6, d: 3, r: 1.2 };
    brass.push(S(k.slabOf(lip, TOP, 1.6, P, 2, 0.4), { tone: "hi" }));
    brass.push(D(k.corners(lip, 1.4).map(([x, cy]) => at([x, cy, TOP + 1.6])), { size: 0.4 }));
  }
  const ticks = k.topTicks(SLOT.y + SLOT.d + 5.4, SLOT.y + SLOT.d + 11, 1.6, 6, SLOT.x + 6, TOP + 0.2, [1.6, 3], P, "y");
  brass.push(L(ticks.minor, { tone: "lo", free: true }), L(ticks.major, { tone: "mid", free: true }));
  brass.push(wear("brand", S(k.slabOf({ x: SLOT.x, y: SLOT.y - 12, w: 34, d: 2.4, r: 1 }, TOP, 0.5, P, 2), { tone: "hi", crease: "none" })));
  return wear("brass", brass.join("")) + wear("walnut", slot.join(""));
}

// ---------- brass bell ----------
function bell() {
  const cx = 102;
  const cy = -44;
  const out = [];
  out.push(S(k.cylinder(cx, cy, 11, TOP, 1.6, P, 32), { tone: "lo" }));
  out.push(S(k.cylinder(cx, cy, 7.5, TOP + 1.6, 1.8, P, 32), { tone: "mid" }));
  out.push(S(k.cylinder(cx, cy, 3.2, TOP + 3.4, 9, P, 24), { tone: "mid" }));
  out.push(S(k.cylinder(cx, cy, 12.5, TOP + 12.4, 2.2, P, 40, 0.5), { tone: "lo" }));
  out.push(S(k.cylinder(cx, cy, 10.5, TOP + 14.6, 7, P, 40, 0.7), { tone: "hi" }));
  out.push(S(k.cylinder(cx, cy, 6.5, TOP + 21.6, 3.4, P, 32, 0.5), { tone: "hi" }));
  out.push(L(k.ring(cx, cy, 10.5, TOP + 14.6, P, 32), { tone: "faint" }));
  out.push(L(k.sideArc(cx, cy, 10.5, TOP + 20, P, 32), { tone: "faint" }));
  out.push(S(k.cylinder(cx, cy, 2.4, TOP + 25, 2.4, P, 20), { tone: "mid" }));
  out.push(D([at([cx, cy, TOP + 27.4])], { size: 0.55, tone: "hi" }));
  out.push(L(k.lineOnTop([cx - 28, cy + 4], [cx - 13, cy + 2], TOP + 1, P), { tone: "mid", free: true }));
  out.push(S(k.cylinder(cx - 28, cy + 4, 3.4, TOP, 2.4, P, 20), { tone: "lo" }));
  out.push(D([at([cx - 28, cy + 4, TOP + 2.4]), at([cx - 13, cy + 2, TOP + 1])], { size: 0.5 }));
  return wear("brass", out.join(""));
}

// ---------- the one envelope ----------
function envelope() {
  const z = TOP + 1.6;
  const out = [];
  out.push(S(k.slabOf(k.insetPlan(ENV, -1.4), z - 0.5, 1.1, P, 3), { tone: "lo" }));
  const paper = S(k.slabOf(ENV, z, 3.2, P, 2, 0.5), { tone: "hi" });
  const flap = [
    k.onTop([[ENV.x + 1, ENV.y + 2], [ENV.x + ENV.w / 2, ENV.y + ENV.d * 0.58], [ENV.x + ENV.w - 1, ENV.y + 2]], z + 3.2, P),
    k.onTop([[ENV.x + 1, ENV.y + ENV.d - 2], [ENV.x + ENV.w / 2, ENV.y + ENV.d * 0.5], [ENV.x + ENV.w - 1, ENV.y + ENV.d - 2]], z + 3.2, P),
  ].join("");
  const detail = L(flap, { tone: "faint", free: true });
  const sealX = ENV.x + ENV.w / 2;
  const sealY = ENV.y + ENV.d * 0.56;
  const seal = wear("brand", [
    S(k.cylinder(sealX, sealY, 8.2, z + 3.2, 0.9, P, 32), { tone: "lo" }),
    S(k.cylinder(sealX, sealY, 7, z + 4.1, 1.3, P, 32, 0.3), { tone: "hi" }),
    L(k.ring(sealX, sealY, 5.2, z + 5.4, P, 28), { tone: "lo" }),
    L(k.lineOnTop([sealX - 2.6, sealY], [sealX + 2.6, sealY], z + 5.4, P), { tone: "lo" }),
    D([at([sealX, sealY, z + 5.4])], { size: 0.5, tone: "hi" }),
  ].join(""));
  out.push(a.amFloat(paper + detail + seal, P, { rise: 3.5, period: 6600, delay: 400, halo: `<path class="iso-halo" d="${k.haloOf(ENV, z - 1, 0.1, P)}" style="filter:blur(5px)"/>` }));
  return out.join("");
}

// ---------- front engraving ----------
function engraving() {
  const z = CASE_Z + 0.5;
  const plate = { x: -66, y: CASE.y + CASE.d - 7, w: 52, d: 5.6, r: 1.2 };
  const out = [S(k.slabOf(plate, CASE_Z, 0.6, P, 2), { tone: "lo", crease: "none" })];
  out.push(L([[8, 22], [12, 16], [16, 19]].map(([dx, len], i) => k.lineOnTop([plate.x + dx, plate.y + 2 + i * 1.1], [plate.x + dx + len, plate.y + 2 + i * 1.1], z, P)).join(""), { tone: "lo", free: true }));
  out.push(D([at([plate.x + 3, plate.y + 2.8, z]), at([plate.x + plate.w - 3, plate.y + 2.8, z])], { size: 0.42 }));
  return wear("brass", out.join(""));
}

// Painter's order: ground, case, lid, then the objects standing on the lid.
const body = [base(), caseBody(), lid(), bell(), envelope(), engraving()].join("");

const name = dark ? "dove-post-dark" : "dove-post";
const svg = a.assetSvg({
  width: W,
  height: H,
  label: "An isometric brass and walnut desk letterbox holding exactly one envelope with a red wax seal, with a small brass bell beside it.",
  body,
  paper: PAPER,
  accents: { brand: BRAND, brass: BRASS, walnut: WALNUT },
  weight: 0.8,
  id: name,
});
writeFileSync(join(HERE, `${name}.svg`), svg);
writeFileSync(join(HERE, `${name}.html`), a.previewHtml({ title: name, svg, paper: PAPER, width: W, safe: SAFE }));
console.log(`wrote ${name}.svg (${(svg.length / 1024).toFixed(0)} KB)`);
