/**
 * Release facts, in one place.
 *
 * The landing page and `/download` both read this. `sha256` and `bytes` are
 * filled in from the published artefact; until then the page omits the row
 * rather than printing a stale number from the previous build.
 */
export const RELEASE = {
  version: "2.1.1",
  released: "2026-12-09",
  /** GitHub's `latest` alias, so the link never rots between releases. */
  apk: "https://github.com/danny192168/Daedove/releases/latest/download/Daedove-v2.1.1.apk",
  page: "https://github.com/danny192168/Daedove/releases/latest",
  repo: "https://github.com/danny192168/Daedove",
  issues: "https://github.com/danny192168/Daedove/issues",
  minAndroid: "8.0",
  bytes: 108689377 as number | null,
  sha256: "b25671f15e8966487bf1f03f53fd5bedb0cef1701bf9558f64447a48c14d068c" as string | null,
  /** What changed, newest first — three lines is enough for a download page. */
  highlights: [
    "Profile editor rebuilt: one screen, save pinned to the bottom, unsaved changes ask first.",
    "Photos now upload for real, and a re-upload replaces the old picture everywhere.",
    "Since 2.1.1 the app updates itself in the background — no new APK for JS fixes.",
  ],
};

export function formatBytes(bytes: number | null) {
  if (!bytes) return null;
  const mb = bytes / 1024 / 1024;
  return `${Math.round(mb)} MB`;
}
