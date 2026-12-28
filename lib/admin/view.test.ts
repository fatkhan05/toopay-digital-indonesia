import { describe, expect, it } from "vitest"
import type { Order } from "@/lib/orders/types"
import { PROCESSING_SLOW_AFTER_MS } from "@/lib/orders/support"
import { PAGE_SIZE, attentionQueue, attentionReason, findOrders, pageOfOrders, toAdminDetail } from "./view"

const NOW = Date.UTC(2026, 11, 28, 5, 0, 0)
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`

function order(n: number, patch: Partial<Order> = {}): Order {
  return {
    id: id(n),
    status: "BERHASIL",
    sku: "pln-50000",
    serviceSlug: "pln",
    kind: "pln",
    productLabel: "Token PLN 50.000",
    customerNo: "532112345678",
    details: [{ label: "Nomor meter", value: "5321 1234 5678" }],
    quote: { price: 50_000, penalty: 0, adminFee: 2_500, discount: 0, paymentFee: 0, total: 52_500 },
    createdAt: NOW - 60_000,
    updatedAt: NOW,
    expiresAt: NOW,
    history: [{ status: "DRAFT", at: NOW - 60_000 }],
    ...patch,
  }
}

describe("attention", () => {
  const slowPaidAt = NOW - PROCESSING_SLOW_AFTER_MS

  it("flags refunds until they are recorded, and slow supplier orders", () => {
    expect(attentionReason(order(1, { status: "REFUND_DIPROSES" }), NOW)).toBe("refund")
    expect(attentionReason(order(1, { status: "REFUND_DIPROSES", refund: { sentAt: NOW, reference: "TRF1", recordedBy: "a" } }), NOW)).toBeNull()
    expect(attentionReason(order(1, { status: "DIPROSES", paidAt: slowPaidAt }), NOW)).toBe("slow")
    expect(attentionReason(order(1, { status: "DIPROSES", paidAt: slowPaidAt + 1 }), NOW)).toBeNull()
    expect(attentionReason(order(1), NOW)).toBeNull()
  })

  it("puts the longest wait first", () => {
    const rows = attentionQueue(
      [order(1, { status: "REFUND_DIPROSES", paidAt: NOW - 1_000 }), order(2), order(3, { status: "DIPROSES", paidAt: slowPaidAt })],
      NOW
    )
    expect(rows.map((row) => row.id)).toEqual([id(3), id(1)])
  })
})

describe("toAdminDetail", () => {
  it("never carries the token or the full customer number", () => {
    const detail = toAdminDetail(order(1, { supplier: { submitted: true, serialNumber: "1234 5678 9012 3456 7890" } }), NOW)
    const json = JSON.stringify(detail)
    expect(json).not.toContain("1234 5678 9012")
    expect(json).not.toContain("532112345678")
    expect(json).not.toContain("5321 1234 5678")
    expect(detail.supplier.hasSerialNumber).toBe(true)
    expect(detail.customerNoMasked).toBe("5321****5678")
  })
})

describe("pageOfOrders", () => {
  const orders = Array.from({ length: PAGE_SIZE + 1 }, (_, index) => order(index + 1, { status: index === 0 ? "GAGAL" : "BERHASIL" }))

  it("pages, and clamps page numbers that do not exist", () => {
    expect(pageOfOrders(orders, {}, NOW)).toMatchObject({ page: 1, pages: 2, total: PAGE_SIZE + 1 })
    expect(pageOfOrders(orders, { page: "2" }, NOW).rows).toHaveLength(1)
    expect(pageOfOrders(orders, { page: "99" }, NOW).page).toBe(2)
    expect(pageOfOrders(orders, { page: "abc" }, NOW).page).toBe(1)
  })

  it("filters by status and ignores an unknown one", () => {
    expect(pageOfOrders(orders, { status: "GAGAL" }, NOW)).toMatchObject({ status: "GAGAL", total: 1 })
    expect(pageOfOrders(orders, { status: "X" }, NOW)).toMatchObject({ status: undefined, total: PAGE_SIZE + 1 })
  })
})

describe("findOrders", () => {
  const orders = [order(1, { customerNo: "081234567890" }), order(5678, { contactPhone: "081298765432" })]
  const found = (query: string) => findOrders(orders, query).map((item) => item.id)

  it("matches the order number, its suffix and complete phone numbers", () => {
    expect(found(id(1).toUpperCase())).toEqual([id(1)])
    expect(found(" 5678 ")).toEqual([id(5678)])
    expect(found("+62 812-3456-7890")).toEqual([id(1)])
    expect(found("081298765432")).toEqual([id(5678)])
  })

  it("does not match part of a phone number", () => {
    expect(found("08123456")).toEqual([])
    expect(found("pulsa")).toEqual([])
  })
})
