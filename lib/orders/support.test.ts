import { describe, expect, it } from "vitest"
import { PROCESSING_SLOW_AFTER_MS, isProcessingSlow, reportProblemMessage, slowProcessingMessage } from "./support"

const ORDER = { id: "0b6f1d2e-7c1a-4e8b-9f3a-2d5c6b7a3f9a", productLabel: "Token PLN 50.000" }

describe("isProcessingSlow", () => {
  const paidAt = "2026-12-18T09:00:00.000Z"
  const paid = Date.parse(paidAt)

  it("turns slow five minutes after payment", () => {
    expect(isProcessingSlow(paidAt, paid + PROCESSING_SLOW_AFTER_MS - 1)).toBe(false)
    expect(isProcessingSlow(paidAt, paid + PROCESSING_SLOW_AFTER_MS)).toBe(true)
  })

  it("is never slow before payment", () => {
    expect(isProcessingSlow(undefined, paid + 60 * 60_000)).toBe(false)
  })
})

describe("messages to CS", () => {
  it("name the order and product only", () => {
    for (const message of [reportProblemMessage(ORDER, "Toopay"), slowProcessingMessage(ORDER, "Toopay")]) {
      expect(message).toContain(ORDER.id)
      expect(message).toContain("Token PLN 50.000")
      expect(message).not.toMatch(/\d{4} \d{4} \d{4}/)
    }
  })
})
