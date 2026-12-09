/**
 * Reads `.env.local` into `process.env` for the admin scripts.
 *
 * The app gets its variables from Expo, but a plain Node script does not.
 * Keeping credentials in one gitignored file means nobody has to paste a
 * database password onto a command line (where it lands in shell history).
 * Existing shell variables win, so `DB_PASS=… node scripts/…` still overrides.
 */
import { readFileSync } from "node:fs";

export function loadLocalEnv() {
  let text = "";
  try {
    text = readFileSync(".env.local", "utf8");
  } catch {
    return;
  }

  for (const line of text.split(/\r?\n/)) {
    if (/^\s*#/.test(line)) continue;
    const match = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (!match) continue;
    const [, key, raw] = match;
    if (process.env[key]) continue;
    process.env[key] = raw.replace(/^(['"])(.*)\1$/, "$2");
  }
}
