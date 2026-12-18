import { describe, expect, it } from "vitest"
import { findPlaceholders, groupFindings, planRoutes, streamedRedirect, visibleMarkup } from "./placeholders.mjs"

const labels = (html: string) => findPlaceholders(html).map((finding: { label: string }) => finding.label)

describe("findPlaceholders", () => {
  it("finds every placeholder form the codebase uses", () => {
    const html = `<main><p>Dikelola oleh [NAMA PT].</p><p>Mitra: [PAYMENT_PARTNER]</p><p>[ISI: alamat kantor]</p>
      <p>Kode [KODE_PROMO], berlaku s.d. [tanggal]. Refund [x] hari.</p><span>[LOGO]</span><p>[KONFIRMASI]</p>
      <dd>[EMAIL CS]</dd></main>`
    expect(labels(html)).toEqual(["[NAMA PT]", "[PAYMENT_PARTNER]", "[ISI: alamat kantor]", "[KODE_PROMO]", "[tanggal]", "[x]", "[LOGO]", "[KONFIRMASI]", "[EMAIL CS]"])
  })

  it("finds data-placeholder elements and gives readable context", () => {
    const findings = findPlaceholders(`<ul><li data-placeholder="payment-logo" class="h-8">QRIS</li></ul>`)
    expect(findings).toEqual([{ label: '<li data-placeholder="payment-logo">', context: "QRIS" }])
  })

  it("ignores scripts, comments and Tailwind arbitrary values", () => {
    const html = `<div class="h-[6.25rem] [&_svg]:size-5 grid-cols-[20rem_minmax(0,1fr)]">Halo<!-- [LOGO] --></div>
      <script>self.__next_f.push([1,"[NAMA PT]"])</script><style>.a[data-x]{}</style>`
    expect(labels(html)).toEqual([])
    expect(visibleMarkup(html)).not.toContain("[")
  })

  it("does not treat ordinary brackets as placeholders", () => {
    expect(labels("<p>Langkah [1] dan [a] serta [Info]</p>")).toEqual([])
  })

  it("reads placeholders in attributes such as meta descriptions", () => {
    expect(labels(`<meta name="description" content="Toopay oleh [NAMA PT]">`)).toEqual(["[NAMA PT]"])
  })
})

describe("streamedRedirect", () => {
  it("reads the refresh tag Next writes for a redirect inside streamed content", () => {
    expect(streamedRedirect('<head><meta id="__next-page-redirect" http-equiv="refresh" content="1;url=/checkout/abc"/></head>')).toBe("/checkout/abc")
    expect(streamedRedirect("<head><title>Toopay</title></head>")).toBeNull()
  })
})

describe("groupFindings", () => {
  it("lists placeholders shared by every page once", () => {
    const layout = { label: "[EMAIL CS]", context: "" }
    const grouped = groupFindings([
      { path: "/", findings: [layout, { label: "[LOGO]", context: "" }] },
      { path: "/cek-status", findings: [layout] },
      { path: "/broken", error: "status 500" },
    ])
    expect(grouped.common).toEqual(["[EMAIL CS]"])
    expect(grouped.pages).toEqual([
      { path: "/", labels: [["[LOGO]", 1]] },
      { path: "/cek-status", labels: [] },
    ])
  })
})

describe("planRoutes", () => {
  it("expands static, prerendered and sampled routes and skips the rest", () => {
    const { urls, skipped } = planRoutes(
      ["/", "/api/orders", "/robots.txt", "/_not-found", "/_global-error", "/dev/outbox", "/produk/[slug]", "/checkout/[orderId]", "/transaksi/[orderId]"],
      ["/", "/produk/pln", "/produk/pulsa"],
      { "/checkout/[orderId]": [{ path: "/checkout/abc", expectStatus: 200 }] }
    )
    expect(urls.map((url: { path: string }) => url.path)).toEqual(["/", "/__cek-placeholder-tidak-ada", "/checkout/abc", "/dev/outbox", "/produk/pln", "/produk/pulsa"])
    expect(urls.find((url: { path: string }) => url.path === "/dev/outbox")).toMatchObject({ expectStatus: 404 })
    expect(skipped.map((entry: { route: string }) => entry.route)).toEqual(["/_global-error", "/transaksi/[orderId]"])
  })
})
