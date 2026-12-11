/**
 * Release facts, in one place.
 *
 * The landing page and `/download` both read this. `sha256` and `bytes` are
 * filled in from the published artefact; until then the page omits the row
 * rather than printing a stale number from the previous build.
 */
export const RELEASE = {
  version: "2.2.1",
  released: "2026-12-12",
  /** GitHub's `latest` alias, so the link never rots between releases. */
  apk: "https://github.com/danny192168/Daedove/releases/latest/download/Daedove-v2.2.1.apk",
  page: "https://github.com/danny192168/Daedove/releases/latest",
  repo: "https://github.com/danny192168/Daedove",
  issues: "https://github.com/danny192168/Daedove/issues",
  minAndroid: "8.0",
  bytes: 109304364 as number | null,
  sha256: "456a569e34d3ed81aade88336ecc41f393240b101282b923a149e195ba5ef4f7" as string | null,
  /** What changed, newest first — three lines is enough for a download page. */
  highlights: [
    "Hardware back closes the conversation and returns to Chats instead of leaving the app.",
    "Reactions open with the four emojis you actually use, plus a full palette behind one tap.",
    "Swipe a message right to reply, with a glyph that appears as the bubble moves.",
  ],
};

export function formatBytes(bytes: number | null) {
  if (!bytes) return null;
  const mb = bytes / 1024 / 1024;
  return `${Math.round(mb)} MB`;
}
