/**
 * Fetches the avatar and photo assets the landing-page mockups use.
 *
 * The app renders avatars from DiceBear cats (`src/ui/Avatar.tsx`), so the
 * screenshots and the mockups agree on the same art. They are cached locally
 * rather than hot-linked: the marketing site should not depend on a third
 * party being up, and local WebP files are a third of the bytes.
 *
 *   node scripts/fetch-demo-assets.mjs
 *
 * Run from `web/`. Writes into `public/avatars` and `public/shots`.
 */
import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const AVATARS = {
  minji: "F0DED6",
  theo: "EAE5D9",
  hana: "FBEAE6",
  jaewon: "EDE8DC",
  sofia: "F6C4B6",
  noah: "D3CBBA",
  yuna: "F0DED6",
};

const PHOTOS = {
  "sample-photo": "https://picsum.photos/id/1015/960/720",
  "sample-video": "https://picsum.photos/id/1039/960/720",
};

async function saveWebp(buffer, path, width) {
  const out = await sharp(buffer).resize({ width, withoutEnlargement: true }).webp({ quality: 88 }).toBuffer();
  await writeFile(path, out);
  console.log(`${path}  ${(out.length / 1024).toFixed(1)} KB`);
}

await mkdir("public/avatars", { recursive: true });
await mkdir("public/shots", { recursive: true });

for (const [seed, bg] of Object.entries(AVATARS)) {
  const url = `https://api.dicebear.com/11.x/cats/png?seed=${encodeURIComponent(seed)}&size=192&backgroundColor=${bg}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${seed}: ${res.status}`);
  await saveWebp(Buffer.from(await res.arrayBuffer()), `public/avatars/${seed}.webp`, 192);
}

for (const [name, url] of Object.entries(PHOTOS)) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${name}: ${res.status}`);
  await saveWebp(Buffer.from(await res.arrayBuffer()), `public/shots/${name}.webp`, 960);
}
