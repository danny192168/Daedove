/**
 * Release facts, in one place.
 *
 * The landing page and `/download` both read this. `sha256` and `bytes` are
 * filled in from the published artefact; until then the page omits the row
 * rather than printing a stale number from the previous build.
 */
export const RELEASE = {
  version: "2.1.2",
  released: "2026-12-09",
  /** GitHub's `latest` alias, so the link never rots between releases. */
  apk: "https://github.com/danny192168/Daedove/releases/latest/download/Daedove-v2.1.2.apk",
  page: "https://github.com/danny192168/Daedove/releases/latest",
  repo: "https://github.com/danny192168/Daedove",
  issues: "https://github.com/danny192168/Daedove/issues",
  minAndroid: "8.0",
  bytes: 108689981 as number | null,
  sha256: "1a5d79f768460166bb35acea9b44e3a50ab145613a47c08215e717913662ab0c" as string | null,
  /** What changed, newest first — three lines is enough for a download page. */
  highlights: [
    "Settings, redesigned: a profile card up top and clear eyebrow sections for what follows.",
    "Profile editing gets the same treatment — calmer fields, clearer focus, same one-screen flow.",
    "The app still updates itself in the background; this build just carries the new shell.",
  ],
};

export function formatBytes(bytes: number | null) {
  if (!bytes) return null;
  const mb = bytes / 1024 / 1024;
  return `${Math.round(mb)} MB`;
}
