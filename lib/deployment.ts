// Only a production deployment may be indexed. Previews still carry placeholders and mock prices.
//
// On Vercel the platform sets VERCEL_ENV ("production" | "preview" | "development").
// Elsewhere set DEPLOY_ENV=production on the production host. With neither set (local builds,
// unknown hosts) the site counts as non-production, so a forgotten variable hides the site
// from search engines instead of exposing a preview.
// Read at build time by next.config.ts, app/robots.ts and app/layout.tsx.

type Env = { VERCEL_ENV?: string; DEPLOY_ENV?: string; [key: string]: string | undefined }

export function isProductionDeployment(env: Env = process.env): boolean {
  return (env.VERCEL_ENV ?? env.DEPLOY_ENV) === "production"
}

export const PREVIEW_ROBOTS_HEADER = { key: "X-Robots-Tag", value: "noindex, nofollow" }
