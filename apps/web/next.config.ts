import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server bundle for the Docker image (see /Dockerfile).
  output: "standalone",
  // Trace files from the monorepo root so packages/shared is included.
  outputFileTracingRoot: path.join(__dirname, "../.."),
  cacheComponents: true,
  // Workspace packages ship TypeScript source; Next.js compiles them.
  transpilePackages: ["@knitting/shared"],
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
