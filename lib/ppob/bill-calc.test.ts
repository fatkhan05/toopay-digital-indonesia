import { describe, expect, it } from "vitest"
import { billTotal, billingPeriods, computeBill, periodRange } from "./bill-calc"
import { billSku, parseBillSku } from "./catalog"

const PLN_RULE = { adminFee: 2_500, per: "month" as const, penaltyPerOverdueMonth: 5_000 }

describe("billingPeriods", () => {
  it("counts back from the current month in Jakarta for arrears", () => {
    // 31 Dec 2026, 18:00 UTC is already 1 Jan 2027 in Jakarta.
    expect(billingPeriods(new Date("2026-12-31T18:00:00Z"), 3, "past")).toEqual(["November 2026", "Desember 2026", "Januari 2027"])
  })

  it("counts forward for months paid in advance", () => {
    expect(billingPeriods(new Date("2026-12-18T03:00:00Z"), 3, "ahead")).toEqual(["Desember 2026", "Januari 2027", "Februari 2027"])
  })
})

describe("periodRange", () => {
  it("shortens a range within one year", () => {
    expect(periodRange(["Oktober 2026", "November 2026", "Desember 2026"])).toBe("Oktober – Desember 2026")
  })

  it("keeps both years across a new year", () => {
    expect(periodRange(["Desember 2026", "Januari 2027"])).toBe("Desember 2026 – Januari 2027")
  })

  it("shows a single month as is", () => {
    expect(periodRange(["Desember 2026"])).toBe("Desember 2026")
  })
})

describe("computeBill", () => {
  it("adds a late fee to every overdue month and the admin fee per month", () => {
    const bill = computeBill(
      "bill-pln-pascabayar",
      [
        { period: "Oktober 2026", amount: 120_000, overdue: true },
        { period: "November 2026", amount: 130_000, overdue: true },
        { period: "Desember 2026", amount: 110_000, overdue: false },
      ],
      PLN_RULE
    )
    expect(bill).toMatchObject({ amount: 360_000, penalty: 10_000, adminFee: 7_500, period: "Oktober – Desember 2026" })
    expect(bill.lines.map((line) => line.penalty)).toEqual([5_000, 5_000, 0])
    expect(billTotal(bill)).toBe(377_500)
  })

  it("charges a per-payment admin fee once", () => {
    const months = [1, 2, 3].map((index) => ({ period: `Bulan ${index}`, amount: 35_000, overdue: false }))
    const bill = computeBill("bill-bpjs-3", months, { adminFee: 2_500, per: "payment", penaltyPerOverdueMonth: 0 })
    expect(billTotal(bill)).toBe(107_500)
  })

  it("needs at least one month", () => {
    expect(() => computeBill("bill-pdam-kota-bandung", [], PLN_RULE)).toThrow(RangeError)
  })
})

describe("bill skus", () => {
  it("round-trips the biller and month count", () => {
    for (const target of [
      { type: "pln-pascabayar" as const },
      { type: "bpjs" as const, months: 12 },
      { type: "pdam" as const, billerId: "kota-medan" },
      { type: "internet" as const, billerId: "first-media" },
    ]) {
      expect(parseBillSku(billSku(target))).toEqual(target)
    }
  })

  it("rejects unknown billers and month counts", () => {
    expect(parseBillSku("bill-pdam-kota-atlantis")).toBeNull()
    expect(parseBillSku("bill-bpjs-0")).toBeNull()
    expect(parseBillSku("bill-bpjs-13")).toBeNull()
    expect(parseBillSku("bill-pln-prabayar")).toBeNull()
  })
})
