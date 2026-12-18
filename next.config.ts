import type { NextConfig } from "next";
import { PREVIEW_ROBOTS_HEADER, isProductionDeployment } from "./lib/deployment";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  // Every response of a non-production deployment carries noindex, including pages that set their own robots.
  headers() {
    if (isProductionDeployment()) return [];
    return [{ source: "/:path*", headers: [PREVIEW_ROBOTS_HEADER] }];
  },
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
