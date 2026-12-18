import { beforeEach, describe, expect, it } from "vitest"
import type { CreateTransactionInput, InquiryRequest, PpobProvider, Product, Transaction } from "@/lib/ppob/types"
import type { CreatePaymentInput, PaymentGateway } from "@/lib/payments/types"
import { DRAFT_TTL_MS, OrderError, PAYMENT_TTL_MS, createOrderService, type OrderService } from "./service"
import { IllegalTransitionError } from "./status"
import { createOrderStore } from "./store"

const PULSA: Product = { sku: "pulsa-telkomsel-10000", category: "pulsa", operatorId: "telkomsel", name: "10.000", nominal: 10_000, price: 10_700, adminFee: 0 }
const PLN: Product = { sku: "pln-50000", category: "pln", name: "50.000", nominal: 50_000, price: 50_000, adminFee: 2_500 }

class FakeProvider implements PpobProvider {
  readonly id = "fake"
  readonly isMock = true
  products = new Map([PULSA, PLN].map((product) => [product.sku, { ...product }]))
  supplierOutcome: Transaction["status"] = "processing"
  createCalls: CreateTransactionInput[] = []
  transactions = new Map<string, Transaction>()

  async getProducts({ skus }: { skus?: string[] } = {}) {
    return [...this.products.values()].filter((product) => !skus || skus.includes(product.sku))
  }

  async inquiry({ type, customerNo }: InquiryRequest) {
    if (customerNo.endsWith("0000")) return { ok: false as const, code: "not_found" as const, message: "Nomor pelanggan tidak ditemukan." }
    return {
      ok: true as const,
      result: {
        type,
        customerNo,
        customerName: "PELANGGAN UJI",
        details: [{ label: "Nomor meter", value: customerNo }],
        bill: type === "pln-prabayar" ? undefined : { sku: `bill-${type}`, period: "Desember 2026", amount: 120_000, adminFee: 2_500 },
      },
    }
  }

  async createTransaction(input: CreateTransactionInput) {
    this.createCalls.push(input)
    const existing = this.transactions.get(input.refId)
    if (existing) return existing
    const transaction: Transaction = { ...input, status: this.supplierOutcome, updatedAt: "" }
    this.transactions.set(input.refId, transaction)
    return transaction
  }

  async getStatus(refId: string) {
    return this.transactions.get(refId) ?? null
  }

  settle(refId: string, status: "success" | "failed") {
    const transaction = this.transactions.get(refId)
    if (!transaction) throw new Error("no transaction")
    transaction.status = status
    transaction.serialNumber = status === "success" ? "1234 5678 9012 3456 7890" : undefined
    transaction.message = status === "failed" ? "Ditolak supplier" : undefined
  }
}

class FakeGateway implements PaymentGateway {
  readonly id = "fake"
  readonly isMock = true
  calls: CreatePaymentInput[] = []
  async createPayment(input: CreatePaymentInput) {
    this.calls.push(input)
    return { reference: `REF-${this.calls.length}`, instructions: { kind: "qris" as const, qrString: "x" } }
  }
}

let time: number
let provider: FakeProvider
let gateway: FakeGateway
let service: OrderService
let ids: number

const KEY_A = "11111111-1111-4111-8111-111111111111"
const KEY_B = "22222222-2222-4222-8222-222222222222"

beforeEach(() => {
  time = Date.UTC(2026, 11, 18, 9, 0, 0)
  provider = new FakeProvider()
  gateway = new FakeGateway()
  ids = 0
  service = createOrderService({
    provider,
    gateway,
    store: createOrderStore(),
    now: () => time,
    newId: () => `00000000-0000-4000-8000-${String(++ids).padStart(12, "0")}`,
  })
})

const confirm = (id: string, overrides: Partial<Parameters<OrderService["confirmOrder"]>[1]> = {}) =>
  service.confirmOrder(id, { paymentMethod: "qris", shownTotal: 10_700, idempotencyKey: KEY_A, ...overrides })

async function paidPulsaOrder(customerNo = "081234567890") {
  const order = await service.createOrder({ sku: PULSA.sku, customerNo })
  await confirm(order.id)
  return service.applyPaymentEvent(order.id, "paid")
}

describe("createOrder", () => {
  it("creates a DRAFT with the server price, ignoring anything else", async () => {
    const order = await service.createOrder({ sku: PULSA.sku, customerNo: "+62 812-3456-7890" })
    expect(order).toMatchObject({ status: "DRAFT", customerNo: "081234567890", productLabel: "Pulsa Telkomsel 10.000", quote: { total: 10_700 } })
    expect(order.id).toHaveLength(36)
  })

  it("rejects a number from another operator", async () => {
    await expect(service.createOrder({ sku: PULSA.sku, customerNo: "081712345678" })).rejects.toMatchObject({ code: "invalid_customer" })
  })

  it("rejects an unknown sku", async () => {
    await expect(service.createOrder({ sku: "pulsa-telkomsel-1", customerNo: "081234567890" })).rejects.toMatchObject({ code: "product_unavailable" })
  })

  it("re-checks a PLN meter on the server and keeps the customer name", async () => {
    const order = await service.createOrder({ sku: PLN.sku, customerNo: "1234 5678 890" })
    expect(order).toMatchObject({ kind: "pln", customerNo: "12345678890", customerName: "PELANGGAN UJI", quote: { total: 52_500 } })
  })

  it("refuses a PLN meter the supplier does not know", async () => {
    await expect(service.createOrder({ sku: PLN.sku, customerNo: "12345670000" })).rejects.toMatchObject({ code: "customer_not_found", status: 404 })
  })

  it("prices postpaid bills from the inquiry", async () => {
    const order = await service.createOrder({ sku: "bill-bpjs", customerNo: "0001234567890001" })
    expect(order).toMatchObject({ kind: "bill", billType: "bpjs", quote: { price: 120_000, adminFee: 2_500, total: 122_500 } })
  })
})

describe("confirmOrder", () => {
  it("moves DRAFT to MENUNGGU_PEMBAYARAN with a 15 minute deadline", async () => {
    const order = await service.createOrder({ sku: PULSA.sku, customerNo: "081234567890" })
    const confirmed = await confirm(order.id)
    expect(confirmed.status).toBe("MENUNGGU_PEMBAYARAN")
    expect(confirmed.payment?.expiresAt).toBe(time + PAYMENT_TTL_MS)
    expect(gateway.calls).toHaveLength(1)
    expect(gateway.calls[0]?.amount).toBe(10_700)
  })

  it("replays the same payment for a retried request with the same key", async () => {
    const order = await service.createOrder({ sku: PULSA.sku, customerNo: "081234567890" })
    const first = await confirm(order.id)
    const second = await confirm(order.id)
    expect(second.payment?.reference).toBe(first.payment?.reference)
    expect(gateway.calls).toHaveLength(1)
  })

  it("creates one payment when two clicks arrive at the same time", async () => {
    const order = await service.createOrder({ sku: PULSA.sku, customerNo: "081234567890" })
    const results = await Promise.allSettled([confirm(order.id), confirm(order.id), confirm(order.id)])
    expect(results.every((result) => result.status === "fulfilled")).toBe(true)
    expect(gateway.calls).toHaveLength(1)
  })

  it("rejects a second confirmation with a different key", async () => {
    const order = await service.createOrder({ sku: PULSA.sku, customerNo: "081234567890" })
    await confirm(order.id)
    await expect(confirm(order.id, { idempotencyKey: KEY_B })).rejects.toMatchObject({ code: "already_confirmed" })
    expect(gateway.calls).toHaveLength(1)
  })

  it("stops when the supplier price changed and stores the new price", async () => {
    const order = await service.createOrder({ sku: PULSA.sku, customerNo: "081234567890" })
    provider.products.get(PULSA.sku)!.price = 11_200

    const error = await confirm(order.id).catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(OrderError)
    expect(error).toMatchObject({ code: "price_changed", status: 409, priceChange: { previousTotal: 10_700, currentTotal: 11_200 } })
    expect((await service.getOrder(order.id))?.quote.total).toBe(11_200)
    expect(gateway.calls).toHaveLength(0)

    const accepted = await confirm(order.id, { shownTotal: 11_200 })
    expect(accepted.status).toBe("MENUNGGU_PEMBAYARAN")
    expect(gateway.calls[0]?.amount).toBe(11_200)
  })

  it("never charges the total the client sent", async () => {
    const order = await service.createOrder({ sku: PULSA.sku, customerNo: "081234567890" })
    await expect(confirm(order.id, { shownTotal: 1 })).rejects.toMatchObject({ code: "price_changed" })
    expect(gateway.calls).toHaveLength(0)
  })

  it("expires a draft that was not confirmed in time", async () => {
    const order = await service.createOrder({ sku: PULSA.sku, customerNo: "081234567890" })
    time += DRAFT_TTL_MS
    await expect(confirm(order.id)).rejects.toMatchObject({ code: "expired", status: 410 })
    expect((await service.getOrder(order.id))?.status).toBe("KADALUARSA")
  })

  it("reports a missing order", async () => {
    await expect(confirm("00000000-0000-4000-8000-999999999999")).rejects.toMatchObject({ code: "order_not_found" })
  })
})

describe("payment events and supplier", () => {
  it("paid -> DIPROSES -> BERHASIL with the serial number", async () => {
    const processing = await paidPulsaOrder()
    expect(processing.status).toBe("DIPROSES")
    expect(provider.createCalls).toEqual([{ refId: processing.id, sku: PULSA.sku, customerNo: "081234567890" }])

    provider.settle(processing.id, "success")
    const done = await service.getOrder(processing.id)
    expect(done?.status).toBe("BERHASIL")
    expect(done?.supplier?.serialNumber).toBe("1234 5678 9012 3456 7890")
    expect(done?.history.map((entry) => entry.status)).toEqual(["DRAFT", "MENUNGGU_PEMBAYARAN", "DIPROSES", "BERHASIL"])
  })

  it("supplier failure after payment -> REFUND_DIPROSES", async () => {
    const processing = await paidPulsaOrder()
    provider.settle(processing.id, "failed")
    expect((await service.getOrder(processing.id))?.status).toBe("REFUND_DIPROSES")
  })

  it("an immediate supplier rejection also goes to refund", async () => {
    provider.supplierOutcome = "failed"
    expect((await paidPulsaOrder()).status).toBe("REFUND_DIPROSES")
  })

  it("ignores a duplicate paid webhook and submits to the supplier once", async () => {
    const processing = await paidPulsaOrder()
    const again = await service.applyPaymentEvent(processing.id, "paid")
    expect(again.status).toBe("DIPROSES")
    expect(provider.createCalls).toHaveLength(1)
  })

  it("failed payment -> GAGAL, with no supplier call", async () => {
    const order = await service.createOrder({ sku: PULSA.sku, customerNo: "081234567890" })
    await confirm(order.id)
    expect((await service.applyPaymentEvent(order.id, "failed")).status).toBe("GAGAL")
    expect(provider.createCalls).toHaveLength(0)
  })

  it("expired payment -> KADALUARSA, both by event and by deadline", async () => {
    const a = await service.createOrder({ sku: PULSA.sku, customerNo: "081234567890" })
    await confirm(a.id)
    expect((await service.applyPaymentEvent(a.id, "expired")).status).toBe("KADALUARSA")

    const b = await service.createOrder({ sku: PULSA.sku, customerNo: "081234567890" })
    await confirm(b.id)
    time += PAYMENT_TTL_MS
    expect((await service.getOrder(b.id))?.status).toBe("KADALUARSA")
  })

  it("rejects a payment for an order that was never confirmed", async () => {
    const order = await service.createOrder({ sku: PULSA.sku, customerNo: "081234567890" })
    await expect(service.applyPaymentEvent(order.id, "paid")).rejects.toBeInstanceOf(IllegalTransitionError)
  })

  it("rejects a payment that arrives after the deadline", async () => {
    const order = await service.createOrder({ sku: PULSA.sku, customerNo: "081234567890" })
    await confirm(order.id)
    time += PAYMENT_TTL_MS
    await expect(service.applyPaymentEvent(order.id, "paid")).rejects.toBeInstanceOf(IllegalTransitionError)
    expect(provider.createCalls).toHaveLength(0)
  })

  it("rejects failing an order that was already paid", async () => {
    const processing = await paidPulsaOrder()
    await expect(service.applyPaymentEvent(processing.id, "failed")).rejects.toBeInstanceOf(IllegalTransitionError)
  })

  it("keeps DIPROSES and retries with the same ref_id when the supplier call errors", async () => {
    const order = await service.createOrder({ sku: PULSA.sku, customerNo: "081234567890" })
    await confirm(order.id)
    const original = provider.createTransaction.bind(provider)
    let fail = true
    provider.createTransaction = async (input) => {
      if (fail) throw new Error("timeout")
      return original(input)
    }
    const errorLog = console.error
    console.error = () => {}
    try {
      expect((await service.applyPaymentEvent(order.id, "paid")).status).toBe("DIPROSES")
    } finally {
      console.error = errorLog
    }
    fail = false
    await service.getOrder(order.id)
    expect(provider.createCalls).toEqual([{ refId: order.id, sku: PULSA.sku, customerNo: "081234567890" }])
  })
})

describe("lookup", () => {
  it("finds an order by phone and suffix, masked and without the receipt link", async () => {
    const order = await paidPulsaOrder()
    const results = await service.lookupByPhone("081234567890", order.id.slice(-4))
    expect(results).toEqual([
      expect.objectContaining({ status: "DIPROSES", customerNoMasked: "0812****7890", total: 10_700, receiptPath: undefined }),
    ])
    expect(JSON.stringify(results)).not.toContain(order.id)
  })

  it("matches the contact phone of a PLN order", async () => {
    const order = await service.createOrder({ sku: PLN.sku, customerNo: "12345678890" })
    await confirm(order.id, { shownTotal: 52_500, contactPhone: "081298765432" })
    const results = await service.lookupByPhone("081298765432", order.id.slice(-4))
    expect(results[0]?.customerNoMasked).toBe("1234****8890")
  })

  it("does not list unconfirmed drafts or other suffixes", async () => {
    const draft = await service.createOrder({ sku: PULSA.sku, customerNo: "081234567890" })
    expect(await service.lookupByPhone("081234567890", draft.id.slice(-4))).toEqual([])
    const paid = await paidPulsaOrder()
    expect(await service.lookupByPhone("081234567890", "ffff")).toEqual([])
    expect(await service.lookupByPhone("081299999999", paid.id.slice(-4))).toEqual([])
  })

  it("links the receipt only for a full order ID", async () => {
    const order = await paidPulsaOrder()
    expect((await service.lookupById(order.id))?.receiptPath).toBe(`/transaksi/${order.id}`)
    expect(await service.lookupById("00000000-0000-4000-8000-999999999999")).toBeNull()
  })
})
