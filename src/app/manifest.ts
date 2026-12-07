import { APP_DESCRIPTION, APP_NAME } from "@/lib/site";
import type { MetadataRoute } from "next";

/**
 * Web app manifest, served by Next.js at `/manifest.webmanifest`.
 *
 * Lets users install the app to their home screen (PWA). The colors mirror
 * `--color-paper` (splash background) and `--color-ink` (status bar) in
 * `globals.css`; manifest values cannot reference CSS variables, so keep
 * them in sync by hand.
 * @see https://developer.mozilla.org/en-US/docs/Web/Manifest
 * @returns The manifest that Next.js serializes to JSON.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: APP_NAME,
    short_name: "YarnLedger",
    description: APP_DESCRIPTION,
    start_url: "/",
    id: "/",
    lang: "en",
    display: "standalone",
    background_color: "#f5f1e8",
    theme_color: "#1f2a44",
    icons: [
      {
        src: "/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
