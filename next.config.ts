import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // 90 for photographs that fill a large frame (About), 75 everywhere else
  images: {
    qualities: [75, 90],
  },
  partialPrefetching: true,
  // the live site and the frozen homepages (/home-old, /home-2026-12-21, /home-2026-12-09) have separate root layouts, so the 404 is app-wide
  experimental: {
    globalNotFound: true,
  },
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
