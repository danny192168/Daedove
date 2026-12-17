import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The site is self-contained under `web/`, but lives inside a parent repo with
  // its own lockfile. Stating the repo root silences Turbopack's multiple-lockfile
  // warning while leaving `web/` as the app directory.
  turbopack: { root: path.join(import.meta.dirname, "..") },
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
