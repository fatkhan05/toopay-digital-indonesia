// Pure helpers for scripts/check-placeholders.mjs. Kept apart so scripts/placeholders.test.ts can cover them.

/**
 * Bracketed placeholders as the codebase writes them: [ISI: ...], [NAMA PT], [PAYMENT_PARTNER], [KONFIRMASI],
 * [KODE_PROMO], [LOGO], [EMAIL CS], plus the lowercase [x] and [tanggal].
 */
export const PLACEHOLDER_PATTERN = /\[(?:[A-Z][A-Z0-9_]*(?: [A-Z0-9_]+)*(?::[^\]<]{0,200})?|x|tanggal)\]/g

const DATA_PLACEHOLDER_PATTERN = /<([a-z][a-z0-9-]*)\b[^>]*?\bdata-placeholder="([^"]*)"/g

/**
 * Drops what a visitor never reads as page content: scripts (the RSC payload repeats the page text),
 * styles, comments, and class attributes (Tailwind arbitrary values such as w-[6rem] use brackets too).
 */
export function visibleMarkup(html) {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\sclass="[^"]*"/g, "")
}

function contextAround(markup, index, length) {
  const start = Math.max(0, index - 80)
  const end = Math.min(markup.length, index + length + 80)
  return markup
    .slice(start, end)
    .replace(/^[^<]*>/, "")
    .replace(/<[^>]*$/, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim()
}

/** Every placeholder in one page's HTML, as { label, context }. */
export function findPlaceholders(html) {
  const markup = visibleMarkup(html)
  const findings = []
  for (const match of markup.matchAll(DATA_PLACEHOLDER_PATTERN)) {
    findings.push({ label: `<${match[1]} data-placeholder="${match[2]}">`, context: contextAround(markup, match.index, match[0].length) })
  }
  for (const match of markup.matchAll(PLACEHOLDER_PATTERN)) {
    findings.push({ label: match[0].length > 60 ? `${match[0].slice(0, 57)}...]` : match[0], context: contextAround(markup, match.index, match[0].length) })
  }
  return findings
}

/**
 * A redirect() inside streamed content cannot change the HTTP status any more, so Next answers 200 with a
 * refresh meta tag. Returns its target, or null when the page really rendered.
 */
export function streamedRedirect(html) {
  const tag = html.match(/<meta\b[^>]*\bid="__next-page-redirect"[^>]*>/)
  if (!tag) return null
  return tag[0].match(/content="\d+;url=([^"]*)"/)?.[1] ?? "?"
}

/** Counts per label, for one page. */
export function countByLabel(findings) {
  const counts = new Map()
  for (const finding of findings) counts.set(finding.label, (counts.get(finding.label) ?? 0) + 1)
  return counts
}

/**
 * Splits labels found on every scanned page (header and footer) from those specific to a page,
 * so the report lists layout placeholders once.
 */
export function groupFindings(pages) {
  const scanned = pages.filter((page) => page.findings)
  const perPage = scanned.map((page) => ({ ...page, counts: countByLabel(page.findings) }))
  const common = new Set()
  if (perPage.length > 1) {
    for (const label of perPage[0].counts.keys()) {
      if (perPage.every((page) => page.counts.has(label))) common.add(label)
    }
  }
  return {
    common: [...common].sort(),
    pages: perPage.map((page) => ({
      path: page.path,
      labels: [...page.counts.entries()].filter(([label]) => !common.has(label)).sort(([a], [b]) => a.localeCompare(b)),
    })),
  }
}

/** Expands app routes into the URLs to fetch. Dynamic routes take their values from `samples`. */
export function planRoutes(appRoutes, prerendered, samples = {}) {
  const urls = []
  const skipped = []
  for (const route of [...new Set(appRoutes)].sort()) {
    if (route.startsWith("/api/") || route === "/api") continue
    if (/\.[a-z]+$/.test(route)) continue
    if (route === "/_global-error") {
      skipped.push({ route, reason: "hanya tampil saat server error" })
      continue
    }
    if (route === "/_not-found") {
      urls.push({ route, path: "/__cek-placeholder-tidak-ada", expectStatus: 404 })
      continue
    }
    // Development tools: proxy.ts must answer 404 in a production build, so the scan checks that too.
    if (route.startsWith("/dev/")) {
      urls.push({ route, path: route, expectStatus: 404 })
      continue
    }
    if (!route.includes("[")) {
      urls.push({ route, path: route, expectStatus: 200 })
      continue
    }
    const pattern = new RegExp(`^${route.replace(/\[[^\]]+\]/g, "[^/]+")}$`)
    const known = prerendered.filter((path) => pattern.test(path))
    const sampled = samples[route] ?? []
    if (known.length === 0 && sampled.length === 0) {
      skipped.push({ route, reason: "tidak ada contoh parameter" })
      continue
    }
    for (const path of known) urls.push({ route, path, expectStatus: 200 })
    for (const sample of sampled) urls.push({ route, ...sample })
  }
  return { urls, skipped }
}
