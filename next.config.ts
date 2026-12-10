import type { NextConfig } from "next";

/**
 * Next.js configuration.
 *
 * Cache Components (`cacheComponents`) is intentionally left OFF.
 * With it on, Next.js prerenders pages at build time, which would freeze the
 * content folder into the build. Site GUI must pick up new or edited files in
 * `content/` without a rebuild, so every page is rendered per request instead.
 * See docs/decisions/0002-render-per-request.md.
 */
const nextConfig: NextConfig = {
  // Keep the content folder inside the server bundle when deploying with
  // output file tracing (e.g. `output: "standalone"` later on).
  outputFileTracingIncludes: {
    "/**": ["./content/**/*"],
  },
};

export default nextConfig;
