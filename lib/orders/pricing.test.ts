import { describe, expect, it } from "vitest"
import { maskNumber, orderIdSuffix } from "./mask"
import { buildQuote, detectPriceChange, quoteFromBill, quoteFromProduct, sameQuote } from "./pricing"

describe("pricing", () => {
  it("adds the admin fee to the product price", () => {
    expect(quoteFromProduct({ price: 50_000, adminFee: 2_500 })).toEqual({ price: 50_000, adminFee: 2_500, total: 52_500 })
  })

  it("handles products without an admin fee", () => {
    expect(quoteFromProduct({ price: 10_700, adminFee: 0 }).total).toBe(10_700)
  })

  it("uses the biller amount for postpaid bills", () => {
    expect(quoteFromBill({ amount: 187_300, adminFee: 2_500 })).toEqual({ price: 187_300, adminFee: 2_500, total: 189_800 })
  })

  it.each([
    [-1, 0],
    [1_000, -500],
    [10.5, 0],
    [0, 2_500],
    [Number.NaN, 0],
  ])("rejects invalid amounts (price %s, admin %s)", (price, adminFee) => {
    expect(() => buildQuote(price, adminFee)).toThrow(RangeError)
  })

  it("compares quotes field by field", () => {
    expect(sameQuote(buildQuote(10_000, 500), buildQuote(10_000, 500))).toBe(true)
    expect(sameQuote(buildQuote(10_000, 500), buildQuote(10_500, 0))).toBe(false)
  })

  it("reports no change when the buyer pays what they saw", () => {
    expect(detectPriceChange(52_500, buildQuote(50_000, 2_500))).toBeNull()
  })

  it("reports the difference when the price went up or down", () => {
    expect(detectPriceChange(52_500, buildQuote(51_000, 2_500))).toEqual({ previousTotal: 52_500, currentTotal: 53_500, difference: 1_000 })
    expect(detectPriceChange(52_500, buildQuote(49_000, 2_500))?.difference).toBe(-1_000)
  })
})

describe("masking", () => {
  it("keeps the first and last four digits of a phone number", () => {
    expect(maskNumber("081234565678")).toBe("0812****5678")
  })

  it("masks long customer numbers the same way", () => {
    expect(maskNumber("0001234567890001")).toBe("0001****0001")
  })

  it("reveals less of short numbers", () => {
    expect(maskNumber("12345678")).toBe("12****78")
  })

  it("takes the lowercase suffix of an order ID", () => {
    expect(orderIdSuffix("3F2B1C4D-0000-4000-8000-00000000A3F9")).toBe("a3f9")
  })
})
