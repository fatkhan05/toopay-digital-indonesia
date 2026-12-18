import "server-only"

import { randomUUID } from "node:crypto"
import { getPaymentMethod, type PaymentMethodId } from "@/data/payment-methods"
import { formatPhone } from "@/lib/format"
import { checkPhone, getOperator } from "@/lib/operators"
import { productLabel } from "@/lib/ppob/labels"
import type { BillType, InquiryResult, PpobProvider } from "@/lib/ppob/types"
import type { PaymentGateway } from "@/lib/payments/types"
import { BILL_RULES, billTypeSchema, customerNumberSchema } from "@/lib/validations"
import { orderIdSuffix, maskNumber } from "./mask"
import { detectPriceChange, quoteFromBill, quoteFromProduct, sameQuote, type PriceChange, type Quote } from "./pricing"
import { isFinal, transition, type OrderStatus } from "./status"
import type { OrderStore } from "./store"
import type { Detail, Order, OrderKind, OrderSummary } from "./types"

export const DRAFT_TTL_MS = 30 * 60_000
export const PAYMENT_TTL_MS = 15 * 60_000

export type OrderErrorCode =
  | "invalid_customer"
  | "product_unavailable"
  | "customer_not_found"
  | "provider_unavailable"
  | "order_not_found"
  | "expired"
  | "already_confirmed"
  | "price_changed"

const HTTP_STATUS: Record<OrderErrorCode, number> = {
  invalid_customer: 422,
  product_unavailable: 422,
  customer_not_found: 404,
  provider_unavailable: 503,
  order_not_found: 404,
  expired: 410,
  already_confirmed: 409,
  price_changed: 409,
}

/** Expected failures with a message that is safe to show the buyer. */
export class OrderError extends Error {
  readonly status: number

  constructor(
    readonly code: OrderErrorCode,
    message: string,
    readonly order?: Order,
    readonly priceChange?: PriceChange
  ) {
    super(message)
    this.name = "OrderError"
    this.status = HTTP_STATUS[code]
  }
}

export type PaymentEvent = "paid" | "failed" | "expired"

const EVENT_TARGET: Record<PaymentEvent, OrderStatus> = {
  paid: "DIPROSES",
  failed: "GAGAL",
  expired: "KADALUARSA",
}

type ResolvedItem = {
  kind: OrderKind
  billType?: BillType
  productLabel: string
  customerNo: string
  customerName?: string
  details: Detail[]
  quote: Quote
}

export type OrderServiceDeps = {
  provider: PpobProvider
  gateway: PaymentGateway
  store: OrderStore
  now?: () => number
  newId?: () => string
  draftTtlMs?: number
  paymentTtlMs?: number
}

export type ConfirmInput = {
  paymentMethod: PaymentMethodId
  shownTotal: number
  idempotencyKey: string
  contactPhone?: string
}

export function createOrderService({
  provider,
  gateway,
  store,
  now = Date.now,
  newId = randomUUID,
  draftTtlMs = DRAFT_TTL_MS,
  paymentTtlMs = PAYMENT_TTL_MS,
}: OrderServiceDeps) {
  function move(order: Order, to: OrderStatus, patch: Partial<Order> = {}): Order {
    const at = now()
    const status = transition(order.status, to)
    return {
      ...order,
      ...patch,
      status,
      updatedAt: at,
      finishedAt: isFinal(status) ? at : order.finishedAt,
      history: [...order.history, { status, at }],
    }
  }

  async function inquire(type: BillType, customerNo: string): Promise<InquiryResult> {
    const outcome = await provider.inquiry({ type, customerNo })
    if (outcome.ok) return outcome.result
    throw new OrderError(outcome.code === "not_found" ? "customer_not_found" : "provider_unavailable", outcome.message)
  }

  function parseCustomerNo(type: BillType, raw: string): string {
    const parsed = customerNumberSchema(type).safeParse(raw)
    if (!parsed.success) throw new OrderError("invalid_customer", parsed.error.issues[0]?.message ?? "Nomor pelanggan tidak valid.")
    return parsed.data
  }

  function parsePhone(raw: string): ReturnType<typeof checkPhone> {
    const phone = checkPhone(raw)
    if (phone.error) throw new OrderError("invalid_customer", phone.error)
    return phone
  }

  /** Looks the product up again at the supplier: price, admin fee and customer name always come from here. */
  async function resolveItem(sku: string, rawCustomerNo: string): Promise<ResolvedItem> {
    if (sku.startsWith("bill-")) {
      const type = billTypeSchema.safeParse(sku.slice("bill-".length))
      if (!type.success || type.data === "pln-prabayar") throw new OrderError("product_unavailable", "Produk ini tidak tersedia.")
      const customerNo = parseCustomerNo(type.data, rawCustomerNo)
      const result = await inquire(type.data, customerNo)
      if (!result.bill || result.bill.sku !== sku) throw new OrderError("provider_unavailable", "Tagihan tidak bisa dicek saat ini. Coba lagi sebentar lagi.")
      return {
        kind: "bill",
        billType: type.data,
        productLabel: `${BILL_RULES[type.data].label} ${result.bill.period}`,
        customerNo,
        customerName: result.customerName,
        details: result.details,
        quote: quoteFromBill(result.bill),
      }
    }

    const [product] = await provider.getProducts({ skus: [sku] })
    if (!product) throw new OrderError("product_unavailable", "Produk ini sudah tidak tersedia. Pilih nominal lain.")
    const quote = quoteFromProduct(product)
    const label = productLabel(product)

    switch (product.category) {
      case "pulsa":
      case "data": {
        const phone = parsePhone(rawCustomerNo)
        const expected = product.operatorId ? getOperator(product.operatorId) : undefined
        if (!phone.operator || phone.operator.id !== product.operatorId) {
          throw new OrderError(
            "invalid_customer",
            `Nomor ${formatPhone(phone.normalized)} bukan nomor ${expected?.name ?? "operator ini"}. Pilih produk sesuai operator nomor tujuan.`
          )
        }
        return {
          kind: product.category,
          productLabel: label,
          customerNo: phone.normalized,
          details: [
            { label: "Nomor HP", value: formatPhone(phone.normalized) },
            { label: "Operator", value: phone.operator.name },
          ],
          quote,
        }
      }
      case "ewallet": {
        const phone = parsePhone(rawCustomerNo)
        return {
          kind: "ewallet",
          productLabel: label,
          customerNo: phone.normalized,
          details: [{ label: "Nomor akun", value: formatPhone(phone.normalized) }],
          quote,
        }
      }
      case "pln": {
        const customerNo = parseCustomerNo("pln-prabayar", rawCustomerNo)
        const result = await inquire("pln-prabayar", customerNo)
        return { kind: "pln", productLabel: label, customerNo, customerName: result.customerName, details: result.details, quote }
      }
    }
  }

  async function submitToSupplier(order: Order): Promise<Order> {
    try {
      // The order ID is the supplier ref_id: a resubmission after a timeout cannot create a second transaction.
      const transaction = await provider.createTransaction({ refId: order.id, sku: order.sku, customerNo: order.customerNo })
      const submitted: Order = { ...order, supplier: { submitted: true } }
      if (transaction.status === "success") return move(submitted, "BERHASIL", { supplier: { submitted: true, serialNumber: transaction.serialNumber } })
      if (transaction.status === "failed") return move(submitted, "REFUND_DIPROSES", { supplier: { submitted: true, message: transaction.message } })
      return submitted
    } catch (error) {
      // Outcome unknown: stay DIPROSES and resubmit with the same ref_id on the next read.
      console.error("[orders] supplier submit failed", order.id, error)
      return order
    }
  }

  // TODO(phase 3): runs on every read of a DIPROSES order, so polling clients hit the supplier every 3 s.
  // Throttle to one status check per order per 15 s before going live (docs/backlog.md).
  async function reconcileSupplier(order: Order): Promise<Order> {
    if (!order.supplier?.submitted) return submitToSupplier(order)
    try {
      const transaction = await provider.getStatus(order.id)
      if (!transaction) return submitToSupplier(order)
      if (transaction.status === "success") return move(order, "BERHASIL", { supplier: { submitted: true, serialNumber: transaction.serialNumber } })
      if (transaction.status === "failed") return move(order, "REFUND_DIPROSES", { supplier: { submitted: true, message: transaction.message } })
    } catch (error) {
      console.error("[orders] supplier status check failed", order.id, error)
    }
    return order
  }

  /** Applies deadlines and supplier results. Runs under the order lock. */
  async function settle(order: Order): Promise<Order> {
    let current = order
    const at = now()
    if (current.status === "DRAFT" && at >= current.expiresAt) current = move(current, "KADALUARSA")
    if (current.status === "MENUNGGU_PEMBAYARAN" && current.payment && at >= current.payment.expiresAt) current = move(current, "KADALUARSA")
    if (current.status === "DIPROSES") current = await reconcileSupplier(current)
    if (current !== order) store.save(current)
    return current
  }

  function requireOrder(id: string): Order {
    const order = store.get(id)
    if (!order) throw new OrderError("order_not_found", "Pesanan tidak ditemukan.")
    return order
  }

  function summarize(order: Order, withReceipt: boolean): OrderSummary {
    return {
      idSuffix: orderIdSuffix(order.id),
      status: order.status,
      productLabel: order.productLabel,
      customerNoMasked: maskNumber(order.customerNo),
      total: order.quote.total,
      createdAt: new Date(order.createdAt).toISOString(),
      receiptPath: withReceipt ? `/transaksi/${order.id}` : undefined,
    }
  }

  async function getOrder(id: string): Promise<Order | null> {
    return store.withLock(id, async () => {
      const order = store.get(id)
      return order ? settle(order) : null
    })
  }

  return {
    async createOrder(input: { sku: string; customerNo: string }): Promise<Order> {
      const item = await resolveItem(input.sku, input.customerNo)
      const at = now()
      const order: Order = {
        id: newId(),
        status: "DRAFT",
        sku: input.sku,
        ...item,
        createdAt: at,
        updatedAt: at,
        expiresAt: at + draftTtlMs,
        history: [{ status: "DRAFT", at }],
      }
      store.save(order)
      return order
    },

    getOrder,

    /** DRAFT -> MENUNGGU_PEMBAYARAN. Safe to call twice: the same idempotency key returns the same payment. */
    async confirmOrder(id: string, input: ConfirmInput): Promise<Order> {
      return store.withLock(id, async () => {
        const order = await settle(requireOrder(id))

        if (order.status === "MENUNGGU_PEMBAYARAN" && order.payment?.idempotencyKey === input.idempotencyKey) return order
        if (order.status === "KADALUARSA") throw new OrderError("expired", "Batas waktu pesanan ini sudah habis. Silakan buat pesanan baru.", order)
        if (order.status !== "DRAFT") throw new OrderError("already_confirmed", "Pesanan ini sudah dikonfirmasi sebelumnya.", order)

        const method = getPaymentMethod(input.paymentMethod)
        if (!method) throw new OrderError("invalid_customer", "Pilih metode pembayaran.")

        // Recalculate at the moment of payment: the supplier price may have moved since the order was created.
        const item = await resolveItem(order.sku, order.customerNo)
        let current = order
        if (!sameQuote(item.quote, order.quote) || item.customerName !== order.customerName) {
          current = { ...order, quote: item.quote, customerName: item.customerName, details: item.details, updatedAt: now() }
          store.save(current)
        }

        const change = detectPriceChange(input.shownTotal, item.quote)
        if (change) throw new OrderError("price_changed", "Harga berubah sejak ditampilkan. Periksa total baru sebelum membayar.", current, change)

        const expiresAt = now() + paymentTtlMs
        const payment = await gateway.createPayment({ orderId: id, amount: item.quote.total, method, expiresAt })
        current = move(current, "MENUNGGU_PEMBAYARAN", {
          contactPhone: input.contactPhone,
          payment: { method: method.id, reference: payment.reference, instructions: payment.instructions, expiresAt, idempotencyKey: input.idempotencyKey },
        })
        store.save(current)
        return current
      })
    },

    /**
     * Payment results from the gateway webhook (or the dev simulator). Webhooks are delivered at least once,
     * so an event that was already applied is a no-op. Throws IllegalTransitionError for impossible moves.
     */
    async applyPaymentEvent(id: string, event: PaymentEvent): Promise<Order> {
      return store.withLock(id, async () => {
        const order = await settle(requireOrder(id))
        const target = EVENT_TARGET[event]
        if (order.history.some((entry) => entry.status === target)) return order

        let next = move(order, target, event === "paid" ? { paidAt: now() } : {})
        if (event === "paid") next = await submitToSupplier(next)
        store.save(next)
        return next
      })
    },

    async lookupById(id: string): Promise<OrderSummary | null> {
      const order = await getOrder(id)
      return order ? summarize(order, true) : null
    },

    /** Phone plus the last four characters of the order ID. Never returns the full ID, token or serial number. */
    async lookupByPhone(phone: string, suffix: string): Promise<OrderSummary[]> {
      const matches = store
        .all()
        .filter((order) => order.status !== "DRAFT" && (order.customerNo === phone || order.contactPhone === phone) && orderIdSuffix(order.id) === suffix)
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 5)

      const settled = await Promise.all(matches.map((order) => getOrder(order.id)))
      return settled.filter((order): order is Order => order !== null).map((order) => summarize(order, false))
    },
  }
}

export type OrderService = ReturnType<typeof createOrderService>
