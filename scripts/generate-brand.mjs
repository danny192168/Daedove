/**
 * Daedove brand asset generator.
 *
 * The mark geometry lives in `brand/dove.mjs` — the same module the app and the
 * site import — so the launcher icon, adaptive layers, splash, favicon, PWA
 * icons and in-app logo can never drift.
 *
 * The mark is a full-colour seal: vermilion speech bubble, bone dove, white
 * wing facet, amber beak, charcoal eye. Opaque icons sit on the paper canvas.
 *
 * Run: node scripts/generate-brand.mjs
 */
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { COLORS, FILL, logoSvg, silhouetteSvg } from '../brand/dove.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const { canvas } = COLORS;

/** Full-colour mark on a transparent or supplied ground. */
const mark = (size, fill = FILL.glyph, background = null) => logoSvg({ size, fill, background });

/** Mark on the bone paper tile. */
const tile = (size, fill = FILL.tile) => mark(size, fill, canvas);

/** Single-ink speech-bubble silhouette for system-tinted icons. */
const mono = (size, fill = FILL.monochrome) => silhouetteSvg({ size, fill });

/** Flat colour square, for Android adaptive backgrounds. */
const solid = (size, color) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" fill="${color}"/></svg>`;

// --- composed source SVGs (kept in repo for reuse) --------------------------
const sources = {
  'dove-mark.svg': mark(1024, null),
  'dove-mark-tile.svg': tile(1024),
  'dove-mark-mono.svg': silhouetteSvg({ size: 1024, fill: FILL.glyph }),
};

// --- raster outputs ---------------------------------------------------------
const targets = [
  // launcher icon: paper tile, full-colour mark
  { file: 'assets/icon.png', size: 1024, svg: tile(1024), opaque: true },
  // android adaptive: paper background + foreground inside the safe zone
  { file: 'assets/android-icon-background.png', size: 512, svg: solid(512, canvas), opaque: true },
  { file: 'assets/android-icon-foreground.png', size: 512, svg: mark(512, FILL.adaptive) },
  { file: 'assets/android-icon-monochrome.png', size: 432, svg: mono(432) },
  // splash: transparent mark on the canvas colour (background from app.json)
  { file: 'assets/splash-icon.png', size: 1024, svg: mark(1024, FILL.splash) },
  // favicon: small paper tile
  { file: 'assets/favicon.png', size: 64, svg: tile(64, FILL.compact), opaque: true },
  // android status bar: white silhouette on transparent
  { file: 'assets/notification-icon.png', size: 96, svg: mono(96, FILL.notification) },

  // Next.js app icons
  { file: 'web/src/app/icon.png', size: 512, svg: tile(512), opaque: true },
  { file: 'web/src/app/apple-icon.png', size: 180, svg: tile(180), opaque: true },

  // Expo web / PWA icons
  { file: 'public/icon.png', size: 1024, svg: tile(1024), opaque: true },
  { file: 'public/icon-192.png', size: 192, svg: tile(192), opaque: true },
  { file: 'public/icon-512.png', size: 512, svg: tile(512), opaque: true },
  { file: 'public/apple-touch-icon.png', size: 180, svg: tile(180), opaque: true },
];

async function main() {
  await mkdir(path.join(ROOT, 'assets/brand'), { recursive: true });
  for (const [name, content] of Object.entries(sources)) {
    await writeFile(path.join(ROOT, 'assets/brand', name), content);
  }
  for (const t of targets) {
    const out = path.join(ROOT, t.file);
    await mkdir(path.dirname(out), { recursive: true });
    let pipeline = sharp(Buffer.from(t.svg)).resize(t.size, t.size);
    if (t.opaque) pipeline = pipeline.flatten({ background: canvas });
    await pipeline.png().toFile(out);
    console.log('wrote', t.file);
  }
  console.log('brand assets generated');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
