// Only finished pages belong here: app/sitemap.ts reads this list.
// Stub pages export robots noindex and stay out until they are done.
export const INDEXABLE_ROUTES: { path: string; priority: number }[] = [{ path: "/", priority: 1 }]
