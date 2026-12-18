// Only finished pages belong here: app/sitemap.ts reads this list.
// Stub pages and templates waiting for review export robots noindex and stay out until they are done.
export const INDEXABLE_ROUTES: { path: string; priority: number }[] = [
  { path: "/", priority: 1 },
  { path: "/cek-status", priority: 0.6 },
]

/** Unfinished public pages: keep them out of search results, but let crawlers follow their links. */
export const noIndex = { index: false, follow: true } as const

/** Pages tied to one order (checkout, payment, receipt): never indexed, links not followed. */
export const privatePage = { index: false, follow: false } as const
