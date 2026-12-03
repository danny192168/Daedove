/**
 * Daedove brand asset generator.
 *
 * Single source of truth for the dove mark. Renders the app icon, adaptive
 * icon layers, monochrome icon, splash, favicon and web icons.
 *
 * The bird is drawn as a body swoosh plus a raised wing; the eye is punched out
 * with a mask so the glyph stays transparent and works on any background.
 *
 * Run: node scripts/generate-brand.mjs
 */
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

// --- geometry (viewBox 1024) ------------------------------------------------
const BODY =
  'M170 790 C240 776 310 742 372 686 C446 618 512 534 592 474 C652 428 716 400 780 392 C806 389 824 404 822 430 C819 458 796 476 770 482 C716 494 676 520 640 558 C598 602 566 656 522 700 C472 750 416 788 352 806 C300 820 250 812 214 792 Z';
const WING =
  'M470 672 C470 528 506 392 574 284 C604 232 642 194 690 166 C676 270 656 364 632 452 C606 560 552 642 470 672 Z';
const BEAK = 'M778 394 L872 414 L780 440 Z';
const EYE = { cx: 752, cy: 420, r: 12 };

// bird bounding box for centring / scaling
const BBOX = { x0: 170, y0: 158, x1: 880, y1: 820 };
const CX = (BBOX.x0 + BBOX.x1) / 2; // 525
const CY = (BBOX.y0 + BBOX.y1) / 2; // 489
const BW = BBOX.x1 - BBOX.x0; // 710
const BH = BBOX.y1 - BBOX.y0; // 662

const COLORS = {
  evergreen: '#0E1F1B',
  evergreenSoft: '#12564A',
  bone: '#F4EFE6',
  terracotta: '#E26D4A',
};

/** Wrap the bird so it is centred in a `size` square, occupying `fill` fraction. */
function bird(fill = 0.64, size = 1024, opts = {}) {
  const { body = COLORS.bone, beak = COLORS.terracotta, eyeHole = true, eyeFill = null } = opts;
  const s = (fill * size) / Math.max(BW, BH);
  const tx = size / 2 - s * CX;
  const ty = size / 2 - s * CY;
  const eye = eyeHole
    ? `<circle cx="${EYE.cx}" cy="${EYE.cy}" r="${EYE.r}" fill="#000"/>`
    : `<circle cx="${EYE.cx}" cy="${EYE.cy}" r="${EYE.r}" fill="${eyeFill}"/>`;
  const maskId = `eye-${Math.random().toString(36).slice(2, 8)}`;
  return `<g transform="translate(${tx} ${ty}) scale(${s})">
    <defs>
      <mask id="${maskId}">
        <rect x="-2000" y="-2000" width="6144" height="6144" fill="#fff"/>
        ${eyeHole ? `<circle cx="${EYE.cx}" cy="${EYE.cy}" r="${EYE.r}" fill="#000"/>` : ''}
      </mask>
    </defs>
    <g mask="url(#${maskId})">
      <path d="${BODY}" fill="${body}"/>
      <path d="${WING}" fill="${body}"/>
      <path d="${BEAK}" fill="${beak}"/>
    </g>
    ${eyeHole ? '' : eye}
  </g>`;
}

function svg(size, inner, bg = null) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${
    bg ? `<rect width="${size}" height="${size}" fill="${bg}"/>` : ''
  }${inner}</svg>`;
}

// --- composed source SVGs (kept in repo for reuse in web) --------------------
const sources = {
  'dove-mark.svg': svg(1024, bird(0.64, 1024, { body: COLORS.bone }), COLORS.evergreen),
  'dove-glyph.svg': svg(1024, bird(0.7, 1024, { body: COLORS.evergreen, beak: COLORS.terracotta })),
  'dove-glyph-inverse.svg': svg(1024, bird(0.7, 1024, { body: COLORS.bone, beak: COLORS.terracotta })),
  'dove-glyph-mono.svg': svg(1024, bird(0.7, 1024, { body: '#ffffff', beak: '#ffffff' })),
};

// --- raster outputs ---------------------------------------------------------
const targets = [
  // app icon: full-bleed evergreen tile
  { file: 'assets/icon.png', size: 1024, svg: svg(1024, bird(0.62, 1024, { body: COLORS.bone }), COLORS.evergreen) },
  // android adaptive: background + foreground within safe zone, monochrome
  { file: 'assets/android-icon-background.png', size: 512, svg: svg(512, '', COLORS.evergreen) },
  { file: 'assets/android-icon-foreground.png', size: 512, svg: svg(512, bird(0.58, 512, { body: COLORS.bone })) },
  { file: 'assets/android-icon-monochrome.png', size: 432, svg: svg(432, bird(0.55, 432, { body: '#ffffff', beak: '#ffffff', eyeHole: true })) },
  // splash: transparent bird on paper (background from app.json)
  { file: 'assets/splash-icon.png', size: 1024, svg: svg(1024, bird(0.45, 1024, { body: COLORS.evergreen, beak: COLORS.terracotta, eyeHole: false, eyeFill: '#F2EEE6' })) },
  // favicon: small tile
  { file: 'assets/favicon.png', size: 64, svg: svg(64, bird(0.7, 64, { body: COLORS.bone }), COLORS.evergreen) },
];

const webTargets = [
  { file: 'web/src/app/icon.png', size: 512, svg: svg(512, bird(0.64, 512, { body: COLORS.bone }), COLORS.evergreen) },
  { file: 'web/src/app/apple-icon.png', size: 180, svg: svg(180, bird(0.64, 180, { body: COLORS.bone }), COLORS.evergreen) },
];

async function main() {
  await mkdir(path.join(ROOT, 'assets/brand'), { recursive: true });
  for (const [name, content] of Object.entries(sources)) {
    await writeFile(path.join(ROOT, 'assets/brand', name), content);
  }
  for (const t of [...targets, ...webTargets]) {
    const out = path.join(ROOT, t.file);
    await mkdir(path.dirname(out), { recursive: true });
    await sharp(Buffer.from(t.svg)).resize(t.size, t.size).png().toFile(out);
    console.log('wrote', t.file);
  }
  console.log('brand assets generated');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
