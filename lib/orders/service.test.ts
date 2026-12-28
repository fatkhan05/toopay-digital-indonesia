import { beforeEach, describe, expect, it } from "vitest"
import type { PromoRule } from "@/data/promos"
import type { Notifier, OutgoingMessage } from "@/lib/notify/types"
import type { AccountCheckRequest, CreateTransactionInput, InquiryRequest, PpobProvider, Product, Transaction } from "@/lib/ppob/types"
import type { CreatePaymentInput, PaymentGateway } from "@/lib/payments/types"
import { DRAFT_TTL_MS, OrderError, PAYMENT_TTL_MS, createOrderService, type OrderService } from "./service"
import { IllegalTransitionError } from "./status"
import { createOrderStore } from "./store"

const PULSA: Product = { sku: "pulsa-telkomsel-10000", category: "pulsa", operatorId: "telkomsel", name: "10.000", nominal: 10_000, price: 10_700, adminFee: 0 }
const PLN: Product = { sku: "pln-50000", category: "pln", name: "50.000", nominal: 50_000, price: 50_000, adminFee: 2_500 }
const GOPAY: Product = { sku: "ewallet-gopay-50000", category: "ewallet", walletId: "gopay", name: "50.000", nominal: 50_000, price: 50_000, adminFee: 1_000 }
const MLBB: Product = { sku: "game-mlbb-86", category: "game", gameId: "mlbb", name: "86 Diamond", nominal: 24_500, price: 24_500, adminFee: 0 }

class FakeProvider implements PpobProvider {
  readonly id = "fake"
  readonly isMock = true
  products = new Map([PULSA, PLN, GOPAY, MLBB].map((product) => [product.sku, { ...product }]))
  inquiries: InquiryRequest[] = []
  supplierOutcome: Transaction["status"] = "processing"
  createCalls: CreateTransactionInput[] = []
  transactions = new Map<string, Transaction>()

  async getProducts({ skus }: { skus?: string[] } = {}) {
    return [...this.products.values()].filter((product) => !skus || skus.includes(product.sku))
  }

  async inquiry(request: InquiryRequest) {
    this.inquiries.push(request)
    const { type, customerNo, billerId, months = 1 } = request
    if (customerNo.endsWith("0000")) return { ok: false as const, code: "not_found" as const, message: "Nomor pelanggan tidak ditemukan." }
    if (customerNo.endsWith("2222")) return { ok: false as const, code: "already_paid" as const, message: "Sudah dibayar." }
    const sku = type === "bpjs" ? `bill-bpjs-${months}` : billerId ? `bill-${type}-${billerId}` : `bill-${type}`
    const lines = Array.from({ length: months }, (_, index) => ({ period: `Bulan ${index + 1}`, amount: 120_000, penalty: 0 }))
    return {
      ok: true as const,
      result: {
        type,
        customerNo,
        customerName: "PELANGGAN UJI",
        details: [{ label: "Nomor meter", value: customerNo }],
        bill: type === "pln-prabayar" ? undefined : { sku, period: "Desember 2026", lines, amount: 120_000 * months, penalty: 0, adminFee: 2_500 },
      },
    }
  }

  async checkAccount(request: AccountCheckRequest) {
    const id = request.kind === "ewallet" ? request.customerNo : request.userId
    if (id.endsWith("0000")) return { ok: false as const, code: "not_found" as const, message: "Akun tidak ditemukan." }
    return { ok: true as const, name: `AKUN UJI ${id.slice(-4)}`, details: [] }
  }

  async getBillFee() {
    return { adminFee: 2_500, per: "payment" as const }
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
let sent: OutgoingMessage[]
let rules: PromoRule[]

const PROMO_10: PromoRule = {
  code: "HEMAT10",
  startsAt: "2026-01-01T00:00:00+07:00",
  endsAt: "2026-12-31T23:59:59+07:00",
  minTransaction: 50_000,
  services: "all",
  quota: 2,
  discount: { kind: "percent", basisPoints: 1_000, max: 10_000 },
}
const PROMO_PLN: PromoRule = { ...PROMO_10, code: "PLNSAJA", minTransaction: 0, services: ["pln"], discount: { kind: "flat", amount: 2_000 } }

const KEY_A = "11111111-1111-4111-8111-111111111111"
const KEY_B = "22222222-2222-4222-8222-222222222222"

beforeEach(() => {
  time = Date.UTC(2026, 11, 18, 9, 0, 0)
  provider = new FakeProvider()
  gateway = new FakeGateway()
  ids = 0
  sent = []
  rules = [PROMO_10, PROMO_PLN]
  const notifier: Notifier = { id: "fake", isMock: true, send: async (message) => void sent.push(message) }
  service = createOrderService({
    provider,
    gateway,
    store: createOrderStore(),
    notifier,
    promoRules: () => rules,
    site: { name: "Toopay", url: "https://toopay.test", refundDays: "7" },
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

  it("prices postpaid bills from the inquiry, months included in the sku", async () => {
    const order = await service.createOrder({ sku: "bill-bpjs-3", customerNo: "0001234567890001" })
    expect(order).toMatchObject({ kind: "bill", billType: "bpjs", serviceSlug: "bpjs", productLabel: "BPJS Kesehatan 3 bulan", quote: { price: 360_000, adminFee: 2_500, total: 362_500 } })
    expect(order.billLines).toHaveLength(3)
    expect(provider.inquiries.at(-1)).toMatchObject({ type: "bpjs", months: 3 })
  })

  it("passes the PDAM region from the sku to the supplier", async () => {
    const order = await service.createOrder({ sku: "bill-pdam-kota-bandung", customerNo: "12345678" })
    expect(order.productLabel).toBe("PDAM Kota Bandung Desember 2026")
    expect(provider.inquiries.at(-1)).toMatchObject({ type: "pdam", billerId: "kota-bandung" })
  })

  it("rejects bill skus for unknown regions or month counts", async () => {
    await expect(service.createOrder({ sku: "bill-pdam-kota-atlantis", customerNo: "12345678" })).rejects.toMatchObject({ code: "product_unavailable" })
    await expect(service.createOrder({ sku: "bill-bpjs-13", customerNo: "0001234567890001" })).rejects.toMatchObject({ code: "product_unavailable" })
  })

  it("refuses a bill that is already paid with its own code", async () => {
    await expect(service.createOrder({ sku: "bill-pln-pascabayar", customerNo: "123456782222" })).rejects.toMatchObject({ code: "bill_already_paid", status: 409 })
  })

  it("checks the e-wallet account name on the server", async () => {
    const order = await service.createOrder({ sku: GOPAY.sku, customerNo: "081234567890" })
    expect(order).toMatchObject({ kind: "ewallet", customerName: "AKUN UJI 7890", quote: { total: 51_000 } })
    await expect(service.createOrder({ sku: GOPAY.sku, customerNo: "081234560000" })).rejects.toMatchObject({ code: "customer_not_found" })
  })

  it("validates the game ID and zone, then keeps the nickname", async () => {
    const order = await service.createOrder({ sku: MLBB.sku, customerNo: "12345678", zoneId: "1234" })
    expect(order).toMatchObject({ kind: "game", customerNo: "12345678", zoneId: "1234", customerName: "AKUN UJI 5678", serviceSlug: "game" })
    await expect(service.createOrder({ sku: MLBB.sku, customerNo: "12345678" })).rejects.toMatchObject({ code: "invalid_customer", message: "Masukkan Zone ID." })
    await expect(service.createOrder({ sku: MLBB.sku, customerNo: "123", zoneId: "1234" })).rejects.toMatchObject({ code: "invalid_customer" })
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

describe("payment method fees", () => {
  it("adds the fee of the chosen method and charges that total", async () => {
    const order = await service.createOrder({ sku: PULSA.sku, customerNo: "081234567890" })
    const confirmed = await confirm(order.id, { paymentMethod: "bca", shownTotal: 12_700 })
    expect(confirmed.quote).toMatchObject({ paymentFee: 2_000, total: 12_700 })
    expect(gateway.calls[0]?.amount).toBe(12_700)
  })

  it("stops when the buyer was shown the total without the fee", async () => {
    const order = await service.createOrder({ sku: PULSA.sku, customerNo: "081234567890" })
    await expect(confirm(order.id, { paymentMethod: "gopay", shownTotal: 10_700 })).rejects.toMatchObject({
      code: "price_changed",
      priceChange: { currentTotal: 10_861 },
    })
    expect(gateway.calls).toHaveLength(0)
  })
})

describe("promo codes", () => {
  it("applies a discount on the server and keeps it at confirm", async () => {
    const order = await service.createOrder({ sku: PLN.sku, customerNo: "12345678890" })
    const applied = await service.applyPromo(order.id, " hemat10 ")
    expect(applied.promo).toEqual({ code: "HEMAT10", discount: 5_000 })
    expect(applied.quote.total).toBe(47_500)
    const confirmed = await confirm(order.id, { shownTotal: 47_500 })
    expect(confirmed.quote).toMatchObject({ discount: 5_000, total: 47_500 })
    expect(gateway.calls[0]?.amount).toBe(47_500)
  })

  it("explains why a code does not apply", async () => {
    const pulsa = await service.createOrder({ sku: PULSA.sku, customerNo: "081234567890" })
    await expect(service.applyPromo(pulsa.id, "HEMAT10")).rejects.toMatchObject({ code: "promo_min_transaction" })
    await expect(service.applyPromo(pulsa.id, "PLNSAJA")).rejects.toMatchObject({ code: "promo_wrong_product", message: "Kode ini hanya berlaku untuk PLN." })
    await expect(service.applyPromo(pulsa.id, "TIDAKADA")).rejects.toMatchObject({ code: "promo_not_found" })
  })

  it("allows one code per order", async () => {
    const order = await service.createOrder({ sku: PLN.sku, customerNo: "12345678890" })
    await service.applyPromo(order.id, "HEMAT10")
    await expect(service.applyPromo(order.id, "PLNSAJA")).rejects.toMatchObject({ code: "promo_one_per_order" })
    const removed = await service.removePromo(order.id)
    expect(removed.quote.total).toBe(52_500)
    expect((await service.applyPromo(order.id, "PLNSAJA")).quote.total).toBe(50_500)
  })

  it("counts the quota from confirmed orders and drops the code when it runs out before confirm", async () => {
    const orders = await Promise.all([1, 2, 3].map(() => service.createOrder({ sku: PLN.sku, customerNo: "12345678890" })))
    for (const order of orders) await service.applyPromo(order.id, "HEMAT10")
    await confirm(orders[0]!.id, { shownTotal: 47_500 })
    await confirm(orders[1]!.id, { shownTotal: 47_500, idempotencyKey: KEY_B })

    const error = await confirm(orders[2]!.id, { shownTotal: 47_500 }).catch((caught: unknown) => caught)
    expect(error).toMatchObject({ code: "promo_quota" })
    const dropped = await service.getOrder(orders[2]!.id)
    expect(dropped).toMatchObject({ status: "DRAFT", promo: undefined, quote: { total: 52_500 } })
  })

  it("releases quota when a confirmed order expires", async () => {
    const [a, b, c] = await Promise.all([1, 2, 3].map(() => service.createOrder({ sku: PLN.sku, customerNo: "12345678890" })))
    for (const order of [a!, b!]) {
      await service.applyPromo(order.id, "HEMAT10")
      await confirm(order.id, { shownTotal: 47_500, idempotencyKey: crypto.randomUUID() })
    }
    await expect(service.applyPromo(c!.id, "HEMAT10")).rejects.toMatchObject({ code: "promo_quota" })
    await service.applyPaymentEvent(a!.id, "expired")
    expect((await service.applyPromo(c!.id, "HEMAT10")).promo?.code).toBe("HEMAT10")
  })

  it("rejects codes outside their dates", async () => {
    time = Date.UTC(2027, 0, 5)
    const late = await service.createOrder({ sku: PLN.sku, customerNo: "12345678890" })
    await expect(service.applyPromo(late.id, "HEMAT10")).rejects.toMatchObject({ code: "promo_expired" })
    time = Date.UTC(2025, 11, 1)
    const early = await service.createOrder({ sku: PLN.sku, customerNo: "12345678890" })
    await expect(service.applyPromo(early.id, "HEMAT10")).rejects.toMatchObject({ code: "promo_not_started" })
  })

  it("accepts no code once promos are switched off", async () => {
    rules = []
    const order = await service.createOrder({ sku: PLN.sku, customerNo: "12345678890" })
    await expect(service.applyPromo(order.id, "HEMAT10")).rejects.toMatchObject({ code: "promo_not_found" })
  })
})

describe("reorder", () => {
  it("creates a new draft with the same product and number after expiry", async () => {
    const order = await service.createOrder({ sku: PULSA.sku, customerNo: "081234567890" })
    await confirm(order.id)
    await service.applyPaymentEvent(order.id, "expired")
    const fresh = await service.reorder(order.id)
    expect(fresh.id).not.toBe(order.id)
    expect(fresh).toMatchObject({ status: "DRAFT", sku: PULSA.sku, customerNo: "081234567890" })
  })

  it("refuses to recreate an order that is still running or done", async () => {
    const processing = await paidPulsaOrder()
    await expect(service.reorder(processing.id)).rejects.toMatchObject({ code: "cannot_reorder" })
  })
})

describe("notifications", () => {
  it("sends one receipt per contact when the order succeeds, without the token", async () => {
    const order = await service.createOrder({ sku: PLN.sku, customerNo: "12345678890" })
    await confirm(order.id, { shownTotal: 52_500, contactPhone: "081298765432", contactEmail: "pembeli@contoh.id" })
    await service.applyPaymentEvent(order.id, "paid")
    provider.settle(order.id, "success")
    await service.getOrder(order.id)
    await service.getOrder(order.id)

    expect(sent.map((message) => message.channel)).toEqual(["whatsapp", "email"])
    expect(sent[0]).toMatchObject({ reason: "receipt", to: "081298765432" })
    expect(sent[0]?.body).toContain(`https://toopay.test/transaksi/${order.id}`)
    expect(sent.map((message) => message.body).join()).not.toContain("1234 5678 9012")
  })

  it("sends a refund notice when the supplier rejects", async () => {
    const order = await service.createOrder({ sku: PULSA.sku, customerNo: "081234567890" })
    await confirm(order.id, { contactPhone: "081298765432" })
    await service.applyPaymentEvent(order.id, "paid")
    provider.settle(order.id, "failed")
    await service.getOrder(order.id)
    expect(sent).toHaveLength(1)
    expect(sent[0]).toMatchObject({ reason: "refund" })
    expect(sent[0]?.body).toContain("7 hari kerja")
  })

  it("sends nothing when no contact was given", async () => {
    const processing = await paidPulsaOrder()
    provider.settle(processing.id, "success")
    await service.getOrder(processing.id)
    expect(sent).toEqual([])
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

describe("admin", () => {
  it("lists newest first, applies deadlines and never calls the supplier", async () => {
    const first = await service.createOrder({ sku: PULSA.sku, customerNo: "081234567890" })
    time += 1_000
    const paid = await paidPulsaOrder("081234567891")
    const submissions = provider.createCalls.length
    provider.settle(paid.id, "success")

    time += DRAFT_TTL_MS
    const orders = await service.listOrders()
    expect(orders.map((order) => [order.id, order.status])).toEqual([
      [paid.id, "DIPROSES"],
      [first.id, "KADALUARSA"],
    ])
    expect(provider.createCalls).toHaveLength(submissions)
  })

  it("records a refund once and leaves the status alone", async () => {
    provider.supplierOutcome = "failed"
    const order = await paidPulsaOrder()
    const refund = { reference: "TRF-1", recordedBy: "admin@toopay.test" }

    expect(await service.recordRefund(order.id, refund)).toMatchObject({ status: "REFUND_DIPROSES", refund: { ...refund, sentAt: time } })
    await expect(service.recordRefund(order.id, { ...refund, reference: "TRF-2" })).rejects.toMatchObject({ code: "refund_already_recorded" })
  })

  it("refuses a refund for an order that is not waiting for one", async () => {
    provider.supplierOutcome = "success"
    const order = await paidPulsaOrder()
    await expect(service.recordRefund(order.id, { reference: "TRF-1", recordedBy: "a" })).rejects.toMatchObject({ code: "refund_not_due" })
  })
})
