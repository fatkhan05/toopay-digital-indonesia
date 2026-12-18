import { describe, expect, it } from "vitest"
import { maskNumber, orderIdSuffix } from "./mask"
import { buildQuote, detectPriceChange, paymentFeeFor, quoteFromBill, quoteFromProduct, sameQuote, subtotal, withAdjustments } from "./pricing"

describe("pricing", () => {
  const quote = (price: number, adminFee: number) => buildQuote({ price, adminFee })

  it("adds the admin fee to the product price", () => {
    expect(quoteFromProduct({ price: 50_000, adminFee: 2_500 })).toMatchObject({ price: 50_000, adminFee: 2_500, total: 52_500 })
  })

  it("handles products without an admin fee", () => {
    expect(quoteFromProduct({ price: 10_700, adminFee: 0 }).total).toBe(10_700)
  })

  it("uses the biller amount and adds late fees for postpaid bills", () => {
    expect(quoteFromBill({ amount: 187_300, penalty: 10_000, adminFee: 7_500 })).toEqual({
      price: 187_300,
      penalty: 10_000,
      adminFee: 7_500,
      discount: 0,
      paymentFee: 0,
      total: 204_800,
    })
  })

  it.each([
    [-1, 0],
    [1_000, -500],
    [10.5, 0],
    [0, 2_500],
    [Number.NaN, 0],
  ])("rejects invalid amounts (price %s, admin %s)", (price, adminFee) => {
    expect(() => quote(price, adminFee)).toThrow(RangeError)
  })

  it("never lets a discount exceed the product price", () => {
    expect(() => buildQuote({ price: 10_000, adminFee: 2_500, discount: 10_001 })).toThrow(RangeError)
  })

  it("subtracts the discount and adds the payment fee", () => {
    expect(buildQuote({ price: 50_000, adminFee: 2_500, discount: 5_000, paymentFee: 2_000 }).total).toBe(49_500)
  })

  it("computes flat and percent payment fees, rounding percent fees up", () => {
    expect(paymentFeeFor({ kind: "flat", amount: 2_000 }, 10_700)).toBe(2_000)
    expect(paymentFeeFor({ kind: "percent", basisPoints: 150 }, 10_700)).toBe(161)
    expect(paymentFeeFor({ kind: "percent", basisPoints: 150 }, 10_000)).toBe(150)
  })

  it("applies the percent fee after the discount", () => {
    const base = quote(50_000, 2_500)
    const adjusted = withAdjustments(base, { discount: 5_000, fee: { kind: "percent", basisPoints: 150 } })
    expect(adjusted).toMatchObject({ discount: 5_000, paymentFee: 713, total: 48_213 })
  })

  it("measures the subtotal before discount and fee", () => {
    expect(subtotal(buildQuote({ price: 100_000, penalty: 5_000, adminFee: 2_500, discount: 9_000 }))).toBe(107_500)
  })

  it("compares quotes field by field", () => {
    expect(sameQuote(quote(10_000, 500), quote(10_000, 500))).toBe(true)
    expect(sameQuote(quote(10_000, 500), quote(10_500, 0))).toBe(false)
    expect(sameQuote(quote(10_000, 500), withAdjustments(quote(10_000, 500), { fee: { kind: "flat", amount: 1 } }))).toBe(false)
  })

  it("reports no change when the buyer pays what they saw", () => {
    expect(detectPriceChange(52_500, quote(50_000, 2_500))).toBeNull()
  })

  it("reports the difference when the price went up or down", () => {
    expect(detectPriceChange(52_500, quote(51_000, 2_500))).toEqual({ previousTotal: 52_500, currentTotal: 53_500, difference: 1_000 })
    expect(detectPriceChange(52_500, quote(49_000, 2_500))?.difference).toBe(-1_000)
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
