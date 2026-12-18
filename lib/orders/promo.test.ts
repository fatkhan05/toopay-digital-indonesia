import { describe, expect, it } from "vitest"
import { TEST_PROMO_RULES, type PromoRule } from "@/data/promos"
import { discountFor, evaluatePromo, findPromo, type PromoContext } from "./promo"

const RULE: PromoRule = {
  code: "HEMAT10",
  startsAt: "2026-12-01T00:00:00+07:00",
  endsAt: "2026-12-31T23:59:59+07:00",
  minTransaction: 50_000,
  services: ["pln", "pulsa"],
  quota: 10,
  discount: { kind: "percent", basisPoints: 1_000, max: 10_000 },
}

const context = (overrides: Partial<PromoContext> = {}): PromoContext => ({
  serviceSlug: "pln",
  price: 100_000,
  subtotal: 102_500,
  now: Date.parse("2026-12-18T10:00:00+07:00"),
  used: 0,
  ...overrides,
})

describe("evaluatePromo", () => {
  it("gives a percent discount up to the cap", () => {
    expect(evaluatePromo(RULE, context())).toMatchObject({ ok: true, discount: 10_000 })
    expect(evaluatePromo(RULE, context({ price: 60_000, subtotal: 62_500 }))).toMatchObject({ ok: true, discount: 6_000 })
    expect(evaluatePromo(RULE, context({ price: 500_000, subtotal: 502_500 }))).toMatchObject({ ok: true, discount: 10_000 })
  })

  it("checks the start and end dates", () => {
    expect(evaluatePromo(RULE, context({ now: Date.parse("2026-11-30T23:59:00+07:00") }))).toMatchObject({ ok: false, code: "promo_not_started" })
    expect(evaluatePromo(RULE, context({ now: Date.parse("2027-01-01T00:00:01+07:00") }))).toMatchObject({
      ok: false,
      code: "promo_expired",
      message: "Promo ini sudah berakhir pada 31 Desember 2026.",
    })
  })

  it("measures the minimum against the subtotal and says how far off it is", () => {
    expect(evaluatePromo(RULE, context({ price: 47_000, subtotal: 49_500 }))).toEqual({
      ok: false,
      code: "promo_min_transaction",
      message: "Kode ini berlaku untuk transaksi minimal Rp\u00a050.000. Transaksi ini Rp\u00a049.500.",
    })
  })

  it("limits the code to its products", () => {
    expect(evaluatePromo(RULE, context({ serviceSlug: "bpjs" }))).toEqual({
      ok: false,
      code: "promo_wrong_product",
      message: "Kode ini hanya berlaku untuk PLN dan Pulsa & Data.",
    })
  })

  it("stops at the quota", () => {
    expect(evaluatePromo(RULE, context({ used: 9 })).ok).toBe(true)
    expect(evaluatePromo(RULE, context({ used: 10 }))).toMatchObject({ ok: false, code: "promo_quota" })
  })

  it("treats an unknown code or placeholder dates as not found", () => {
    expect(evaluatePromo(undefined, context())).toMatchObject({ ok: false, code: "promo_not_found" })
    expect(evaluatePromo({ ...RULE, endsAt: null }, context())).toMatchObject({ ok: false, code: "promo_not_found" })
  })
})

describe("discountFor", () => {
  it("never discounts more than the product price", () => {
    expect(discountFor({ ...RULE, discount: { kind: "flat", amount: 20_000 } }, 10_700)).toBe(10_700)
  })

  it("rounds percent discounts down to whole rupiah", () => {
    expect(discountFor(RULE, 10_705)).toBe(1_070)
  })
})

describe("findPromo", () => {
  it("matches codes regardless of case and spaces", () => {
    expect(findPromo([RULE], "  hemat10 ")?.code).toBe("HEMAT10")
    expect(findPromo([RULE], "HEMAT 10")).toBeUndefined()
  })

  it("keeps every test code test-only", () => {
    expect(TEST_PROMO_RULES.every((rule) => rule.testOnly)).toBe(true)
  })
})
