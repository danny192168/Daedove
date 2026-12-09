import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `src/components/dove.tsx` imports the shared mark from `<repo>/brand`, so the
  // workspace root is the repository, not `web/`. Stating it silences the
  // multiple-lockfile warning without cutting Turbopack off from that file.
  turbopack: { root: path.join(import.meta.dirname, "..") },
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
