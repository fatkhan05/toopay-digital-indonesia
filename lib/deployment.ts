// Only a production deployment may be indexed. Previews still carry placeholders and mock prices.
//
// On Vercel the platform sets VERCEL_ENV ("production" | "preview" | "development").
// Elsewhere set DEPLOY_ENV=production on the production host. With neither set (local builds,
// unknown hosts) the site counts as non-production, so a forgotten variable hides the site
// from search engines instead of exposing a preview.
// Read at build time by next.config.ts, app/robots.ts and app/layout.tsx.

type Env = { VERCEL_ENV?: string; DEPLOY_ENV?: string; CI?: string; VERCEL?: string; [key: string]: string | undefined }

export function isProductionDeployment(env: Env = process.env): boolean {
  return (env.VERCEL_ENV ?? env.DEPLOY_ENV) === "production"
}

/**
 * The line a hosted build prints when it produces a preview, so a production deploy that lost its
 * environment variable shows up in the build log. Local builds stay quiet: they are always previews.
 */
export function previewBuildWarning(env: Env = process.env): string | null {
  const hosted = Boolean(env.CI || env.VERCEL)
  if (!hosted || isProductionDeployment(env)) return null
  const source = env.VERCEL_ENV ? `VERCEL_ENV=${env.VERCEL_ENV}` : `DEPLOY_ENV=${env.DEPLOY_ENV || "(kosong)"}`
  return `PREVIEW MODE: noindex aktif (${source}). Kalau ini production, set DEPLOY_ENV=production atau deploy sebagai production di Vercel, lalu build ulang.`
}

export const PREVIEW_ROBOTS_HEADER = { key: "X-Robots-Tag", value: "noindex, nofollow" }
