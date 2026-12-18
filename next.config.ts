import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { PREVIEW_ROBOTS_HEADER, isProductionDeployment, previewBuildWarning } from "./lib/deployment";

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

export default function config(phase: string): NextConfig {
  // Build workers load this file again and inherit process.env, so the marker keeps the warning to one line.
  const warning = phase === PHASE_PRODUCTION_BUILD && !process.env.TOOPAY_PREVIEW_WARNED ? previewBuildWarning() : null;
  if (warning) {
    console.warn(warning);
    process.env.TOOPAY_PREVIEW_WARNED = "1";
  }
  return nextConfig;
}
