/**
 * Turns real phone screenshots into the images the landing page shows.
 *
 * Drop captures named after the screens into `web/screenshots/` —
 * `chats.png`, `thread.png`, `people.png`, `profile.png`, `settings.png` (png,
 * jpg or webp) — then run:
 *
 *   node scripts/screenshots.mjs           # convert and switch the page over
 *   node scripts/screenshots.mjs --reset   # back to the drawn screens
 *
 * Each shot is padded to 1080 × 2400 (the Pixel 8's 20:9 panel, the shape of
 * the CSS frame) with the screenshot's own dominant colour, then written to
 * `public/shots/<kind>.webp`. `src/lib/shots.json` records which screens have
 * a photograph, so the mockup draws itself only where there is no capture —
 * no page edits, no deleted files.
 *
 * Run from `web/`.
 */
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const KINDS = ["chats", "thread", "people", "profile", "settings"];
const SRC_DIR = "screenshots";
const OUT_DIR = path.join("public", "shots");
const FLAGS = path.join("src", "lib", "shots.json");
const EXT = [".png", ".jpg", ".jpeg", ".webp"];
const WIDTH = 1080; // 360 × 3 — the hero renders at up to 340 CSS px
const HEIGHT = 2400; // 20:9, matching src/components/phone.tsx
const QUALITY = 86;

const reset = process.argv.includes("--reset");

async function findSource(kind) {
  const files = await readdir(SRC_DIR).catch(() => []);
  const hit = files.find(
    (f) => path.parse(f).name === kind && EXT.includes(path.extname(f).toLowerCase())
  );
  return hit ? path.join(SRC_DIR, hit) : null;
}

async function convert(kind, file) {
  const image = sharp(file, { failOn: "error" });
  const { width, height } = await image.metadata();
  const { dominant } = await image.stats();

  const buffer = await image
    .resize({
      width: WIDTH,
      height: HEIGHT,
      fit: "contain",
      background: { r: dominant.r, g: dominant.g, b: dominant.b },
      withoutEnlargement: false,
    })
    .webp({ quality: QUALITY, effort: 5 })
    .toBuffer();

  const out = path.join(OUT_DIR, `${kind}.webp`);
  await writeFile(out, buffer);
  const kb = (buffer.length / 1024).toFixed(0);
  console.log(
    `${kind.padEnd(9)} ${String(width).padStart(4)}×${String(height).padEnd(4)} → ${WIDTH}×${HEIGHT}  ${kb.padStart(4)} KB`
  );
  return true;
}

await mkdir(OUT_DIR, { recursive: true });

const flags = {};
for (const kind of KINDS) {
  if (reset) {
    await rm(path.join(OUT_DIR, `${kind}.webp`), { force: true });
    flags[kind] = false;
    continue;
  }
  const file = await findSource(kind);
  if (!file) {
    await rm(path.join(OUT_DIR, `${kind}.webp`), { force: true });
    flags[kind] = false;
    console.log(`${kind.padEnd(9)} — no capture, the page keeps the drawing`);
    continue;
  }
  flags[kind] = await convert(kind, file);
}

await writeFile(FLAGS, `${JSON.stringify(flags, null, 2)}\n`);

const on = Object.values(flags).filter(Boolean).length;
console.log(
  reset
    ? "\nshots.json cleared — every screen is drawn again."
    : `\n${on}/${KINDS.length} screens now use a real capture (src/lib/shots.json).`
);
