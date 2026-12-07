/**
 * Daedove brand asset generator.
 *
 * The dove geometry lives in `brand/dove.mjs` — the same module the app and the
 * site import — so the icon, splash, favicon and in-app mark can never drift.
 *
 * Palette: white tile, ink bird, accent beak.
 *
 * Run: node scripts/generate-brand.mjs
 */
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { COLORS, FILL, doveSvg, VIEWBOX } from '../brand/dove.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');

const { ink, canvas, accent } = COLORS;

/** Transparent bird on the caller's background. */
const mark = (opts) => doveSvg({ body: ink, beak: accent, ...opts });

/** White tile, ink bird, accent beak. */
const tile = (size, fill = FILL.tile) =>
  doveSvg({ size, fill, body: ink, beak: accent, background: canvas });

// --- composed source SVGs (kept in repo for reuse) --------------------------
const sources = {
  'dove-mark.svg': tile(VIEWBOX),
  'dove-glyph.svg': mark({ fill: FILL.glyph }),
  'dove-glyph-inverse.svg': doveSvg({ fill: FILL.glyph, body: canvas, beak: accent }),
  'dove-glyph-mono.svg': doveSvg({ fill: FILL.glyph, body: '#ffffff', beak: '#ffffff' }),
};

// --- raster outputs ---------------------------------------------------------
const targets = [
  // launcher icon: white tile, ink dove
  { file: 'assets/icon.png', size: 1024, svg: tile(1024) },
  // android adaptive: white background + foreground inside the safe zone
  { file: 'assets/android-icon-background.png', size: 512, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" fill="${canvas}"/></svg>` },
  { file: 'assets/android-icon-foreground.png', size: 512, svg: mark({ size: 512, fill: FILL.adaptive }) },
  { file: 'assets/android-icon-monochrome.png', size: 432, svg: doveSvg({ size: 432, fill: FILL.monochrome, body: '#ffffff', beak: '#ffffff' }) },
  // splash: transparent bird on the canvas colour (background from app.json)
  { file: 'assets/splash-icon.png', size: 1024, svg: mark({ size: 1024, fill: FILL.splash, eye: 'fill', eyeFill: canvas }) },
  // favicon: small tile
  { file: 'assets/favicon.png', size: 64, svg: tile(64, FILL.compact) },
];

const webTargets = [
  { file: 'web/src/app/icon.png', size: 512, svg: tile(512) },
  { file: 'web/src/app/apple-icon.png', size: 180, svg: tile(180) },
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
