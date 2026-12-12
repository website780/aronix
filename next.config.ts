import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // 90 for photographs that fill a large frame (About), 75 everywhere else
  images: {
    qualities: [75, 90],
  },
  partialPrefetching: true,
  // the live site and the frozen /home-old copy have separate root layouts, so the 404 is app-wide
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
