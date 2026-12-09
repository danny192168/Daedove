import type { Metadata } from "next";
import { DownloadClient } from "./download-client";
import { RELEASE } from "@/lib/release";

export const metadata: Metadata = {
  title: `Download v${RELEASE.version} for Android`,
  description: `Download Daedove v${RELEASE.version}, a signed Android APK. Version, size, SHA-256 checksum, install steps and what changed.`,
  alternates: { canonical: "https://daedove.citcs.site/download" },
  openGraph: {
    title: `Download Daedove v${RELEASE.version}`,
    description:
      "A signed Android APK, direct from the release page. No store account, nothing bundled.",
    url: "https://daedove.citcs.site/download",
    type: "website",
  },
};

export default function Page() {
  return <DownloadClient />;
}
