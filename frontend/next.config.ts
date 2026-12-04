import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keeps the dev-only badge off the account button and tab bar.
  devIndicators: { position: "bottom-right" },
  /* config options here */
  cacheComponents: true,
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
