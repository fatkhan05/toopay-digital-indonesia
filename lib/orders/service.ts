import "server-only"

import { randomUUID } from "node:crypto"
import { getPaymentMethod, type PaymentMethodId } from "@/data/payment-methods"
import type { PromoRule } from "@/data/promos"
import { getService, serviceSlugForSku } from "@/data/products"
import { formatPhone } from "@/lib/format"
import { orderMessages } from "@/lib/notify/messages"
import type { Notifier } from "@/lib/notify/types"
import { checkPhone, getOperator } from "@/lib/operators"
import { getBiller, getGame, parseBillSku, zoneLabel } from "@/lib/ppob/catalog"
import { productLabel } from "@/lib/ppob/labels"
import type { AccountCheckRequest, BillType, InquiryResult, PpobProvider } from "@/lib/ppob/types"
import type { PaymentGateway } from "@/lib/payments/types"
import { BILL_RULES, customerNumberSchema, gameAccountSchema } from "@/lib/validations"
import { orderIdSuffix, maskNumber } from "./mask"
import { buildQuote, detectPriceChange, quoteFromBill, quoteFromProduct, sameQuote, subtotal, withAdjustments, type PriceChange, type Quote } from "./pricing"
import { evaluatePromo, findPromo, normalizePromoCode, type PromoErrorCode } from "./promo"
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
  | "bill_already_paid"
  | "bill_not_issued"
  | "order_not_found"
  | "expired"
  | "already_confirmed"
  | "price_changed"
  | "cannot_reorder"
  | "refund_not_due"
  | "refund_already_recorded"
  | "promo_disabled"
  | "promo_one_per_order"
  | PromoErrorCode

const HTTP_STATUS: Record<OrderErrorCode, number> = {
  invalid_customer: 422,
  product_unavailable: 422,
  customer_not_found: 404,
  provider_unavailable: 503,
  bill_already_paid: 409,
  bill_not_issued: 409,
  order_not_found: 404,
  expired: 410,
  already_confirmed: 409,
  price_changed: 409,
  cannot_reorder: 409,
  refund_not_due: 409,
  refund_already_recorded: 409,
  promo_disabled: 404,
  promo_one_per_order: 409,
  promo_not_found: 422,
  promo_not_started: 422,
  promo_expired: 422,
  promo_min_transaction: 422,
  promo_wrong_product: 422,
  promo_quota: 422,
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

/** Orders that hold a promo code against its quota: confirmed and not failed or expired. */
const PROMO_HOLDING: readonly OrderStatus[] = ["MENUNGGU_PEMBAYARAN", "DIPROSES", "BERHASIL"]

/** Finished orders that can be bought again as a new order with the same product and number. */
const REORDERABLE: readonly OrderStatus[] = ["KADALUARSA", "GAGAL"]

const NOTIFY_ON: readonly OrderStatus[] = ["BERHASIL", "REFUND_DIPROSES"]

type ResolvedItem = {
  kind: OrderKind
  billType?: BillType
  productLabel: string
  customerNo: string
  zoneId?: string
  customerName?: string
  details: Detail[]
  billLines?: Order["billLines"]
  quote: Quote
}

export type OrderServiceDeps = {
  provider: PpobProvider
  gateway: PaymentGateway
  store: OrderStore
  notifier?: Notifier
  /** Codes the checkout accepts. A function, so tests and env checks can change it per call. */
  promoRules?: () => PromoRule[]
  site?: { name: string; url: string; refundDays: string }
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
  contactEmail?: string
}

export type CreateOrderInput = { sku: string; customerNo: string; zoneId?: string }

const BILL_ERRORS = {
  not_found: "customer_not_found",
  unavailable: "provider_unavailable",
  already_paid: "bill_already_paid",
  not_issued: "bill_not_issued",
} as const

export function createOrderService({
  provider,
  gateway,
  store,
  notifier,
  promoRules = () => [],
  site = { name: "Toopay", url: "http://localhost:3000", refundDays: "[x]" },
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

  async function inquire(type: BillType, customerNo: string, extra: { billerId?: string; months?: number } = {}): Promise<InquiryResult> {
    const outcome = await provider.inquiry({ type, customerNo, ...extra })
    if (outcome.ok) return outcome.result
    throw new OrderError(BILL_ERRORS[outcome.code], outcome.message)
  }

  async function checkAccount(request: AccountCheckRequest): Promise<{ name: string; details: Detail[] }> {
    const outcome = await provider.checkAccount(request)
    if (outcome.ok) return outcome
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
  async function resolveItem({ sku, customerNo: rawCustomerNo, zoneId: rawZoneId }: CreateOrderInput): Promise<ResolvedItem> {
    if (sku.startsWith("bill-")) {
      const target = parseBillSku(sku)
      if (!target) throw new OrderError("product_unavailable", "Produk ini tidak tersedia.")
      const customerNo = parseCustomerNo(target.type, rawCustomerNo)
      const result = await inquire(target.type, customerNo, { billerId: target.billerId, months: target.months })
      if (!result.bill || result.bill.sku !== sku) throw new OrderError("provider_unavailable", "Tagihan tidak bisa dicek saat ini. Coba lagi sebentar lagi.")
      const name = getBiller(target.type, target.billerId)?.name ?? BILL_RULES[target.type].label
      return {
        kind: "bill",
        billType: target.type,
        productLabel: target.type === "bpjs" ? `${name} ${target.months} bulan` : `${name} ${result.bill.period}`,
        customerNo,
        customerName: result.customerName,
        details: result.details,
        billLines: result.bill.lines,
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
        if (!product.walletId) throw new OrderError("product_unavailable", "Produk ini tidak tersedia.")
        const account = await checkAccount({ kind: "ewallet", walletId: product.walletId, customerNo: phone.normalized })
        return { kind: "ewallet", productLabel: label, customerNo: phone.normalized, customerName: account.name, details: account.details, quote }
      }
      case "game": {
        const game = getGame(product.gameId)
        if (!game) throw new OrderError("product_unavailable", "Produk ini tidak tersedia.")
        const parsed = gameAccountSchema(game.id).safeParse({ userId: rawCustomerNo, zoneId: rawZoneId })
        if (!parsed.success) throw new OrderError("invalid_customer", parsed.error.issues[0]?.message ?? "User ID tidak valid.")
        const { userId, zoneId } = parsed.data
        const account = await checkAccount({ kind: "game", gameId: game.id, userId, zoneId })
        const zone = zoneLabel(game, zoneId)
        return {
          kind: "game",
          productLabel: label,
          customerNo: userId,
          zoneId,
          customerName: account.name,
          details: game.zone && zone ? [{ label: game.userId.label, value: userId }, { label: game.zone.label, value: zone }] : [{ label: game.userId.label, value: userId }],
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

  async function sendNotifications(order: Order): Promise<Order> {
    if (!NOTIFY_ON.includes(order.status) || order.notified?.includes(order.status)) return order
    const messages = orderMessages(order, site)
    if (notifier) {
      for (const message of messages) {
        try {
          await notifier.send(message)
        } catch (error) {
          // A failed receipt must never block the order: the receipt page stays the source of truth.
          console.error("[orders] notification failed", order.id, message.channel, error)
        }
      }
    }
    return { ...order, notified: [...(order.notified ?? []), order.status] }
  }

  async function submitToSupplier(order: Order): Promise<Order> {
    try {
      // The order ID is the supplier ref_id: a resubmission after a timeout cannot create a second transaction.
      const transaction = await provider.createTransaction({ refId: order.id, sku: order.sku, customerNo: order.customerNo, zoneId: order.zoneId })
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
    current = await sendNotifications(current)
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

  function promoUses(code: string, exceptId: string): number {
    return store.all().filter((order) => order.id !== exceptId && order.promo?.code === code && PROMO_HOLDING.includes(order.status)).length
  }

  function baseQuote(quote: Quote): Quote {
    return buildQuote({ price: quote.price, penalty: quote.penalty, adminFee: quote.adminFee })
  }

  /** The promo check shared by apply and confirm. Throws OrderError with a buyer-facing message. */
  function checkPromo(order: Order, base: Quote, code: string): number {
    const check = evaluatePromo(findPromo(promoRules(), code), {
      serviceSlug: order.serviceSlug,
      price: base.price,
      subtotal: subtotal(base),
      now: now(),
      used: promoUses(code, order.id),
    })
    if (!check.ok) throw new OrderError(check.code, check.message, order)
    return check.discount
  }

  async function createOrder(input: CreateOrderInput): Promise<Order> {
    const serviceSlug = serviceSlugForSku(input.sku)
    // A service hidden by a feature flag (Voucher Game in production) cannot be bought through the API either.
    if (!serviceSlug || !getService(serviceSlug)) throw new OrderError("product_unavailable", "Produk ini tidak tersedia.")
    const item = await resolveItem(input)
    const at = now()
    const order: Order = {
      id: newId(),
      status: "DRAFT",
      sku: input.sku,
      serviceSlug,
      ...item,
      createdAt: at,
      updatedAt: at,
      expiresAt: at + draftTtlMs,
      history: [{ status: "DRAFT", at }],
    }
    store.save(order)
    return order
  }

  return {
    createOrder,

    getOrder,

    /** Attaches a promo code to a DRAFT order. One code per order; the discount is checked again at confirm. */
    async applyPromo(id: string, rawCode: string): Promise<Order> {
      return store.withLock(id, async () => {
        const order = await settle(requireOrder(id))
        if (order.status === "KADALUARSA") throw new OrderError("expired", "Batas waktu pesanan ini sudah habis. Silakan buat pesanan baru.", order)
        if (order.status !== "DRAFT") throw new OrderError("already_confirmed", "Kode promo hanya bisa dipakai sebelum pembayaran dibuat.", order)
        const code = normalizePromoCode(rawCode)
        if (order.promo && order.promo.code !== code) {
          throw new OrderError("promo_one_per_order", `Satu transaksi hanya bisa memakai satu kode promo. Hapus kode ${order.promo.code} dulu.`, order)
        }
        const base = baseQuote(order.quote)
        const discount = checkPromo(order, base, code)
        const updated: Order = { ...order, promo: { code, discount }, quote: withAdjustments(base, { discount }), updatedAt: now() }
        store.save(updated)
        return updated
      })
    },

    async removePromo(id: string): Promise<Order> {
      return store.withLock(id, async () => {
        const order = await settle(requireOrder(id))
        if (order.status !== "DRAFT") throw new OrderError("already_confirmed", "Pesanan ini sudah dikonfirmasi sebelumnya.", order)
        if (!order.promo) return order
        const updated: Order = { ...order, promo: undefined, quote: baseQuote(order.quote), updatedAt: now() }
        store.save(updated)
        return updated
      })
    },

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
        const item = await resolveItem({ sku: order.sku, customerNo: order.customerNo, zoneId: order.zoneId })

        const finish = async (): Promise<Order> => {
          let current = order
          let discount = 0
          if (order.promo) {
            try {
              discount = checkPromo(order, item.quote, order.promo.code)
            } catch (error) {
              // The code stopped applying (ended, quota used up): drop it and show the buyer the new total.
              if (!(error instanceof OrderError)) throw error
              const dropped: Order = { ...order, ...item, promo: undefined, quote: item.quote, updatedAt: now() }
              store.save(dropped)
              throw new OrderError(error.code, `${error.message} Kode ${order.promo.code} dilepas dari pesanan ini.`, dropped)
            }
          }

          const withoutFee = withAdjustments(item.quote, { discount })
          const quote = withAdjustments(item.quote, { discount, fee: method.fee })
          const promo = order.promo ? { code: order.promo.code, discount } : undefined
          if (!sameQuote(withoutFee, order.quote) || item.customerName !== order.customerName) {
            current = { ...order, quote: withoutFee, promo, customerName: item.customerName, details: item.details, billLines: item.billLines, updatedAt: now() }
            store.save(current)
          }

          const change = detectPriceChange(input.shownTotal, quote)
          if (change) throw new OrderError("price_changed", "Harga berubah sejak ditampilkan. Periksa total baru sebelum membayar.", current, change)

          const expiresAt = now() + paymentTtlMs
          const payment = await gateway.createPayment({ orderId: id, amount: quote.total, method, expiresAt })
          current = move(current, "MENUNGGU_PEMBAYARAN", {
            quote,
            promo,
            contactPhone: input.contactPhone,
            contactEmail: input.contactEmail,
            payment: { method: method.id, reference: payment.reference, instructions: payment.instructions, expiresAt, idempotencyKey: input.idempotencyKey },
          })
          store.save(current)
          return current
        }

        // Quota is counted from confirmed orders, so confirmations that share a code run one at a time.
        return order.promo ? store.withLock(`promo:${order.promo.code}`, finish) : finish()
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
        next = await sendNotifications(next)
        store.save(next)
        return next
      })
    },

    /** A new DRAFT order with the product and number of an expired or failed one. Prices are looked up again. */
    async reorder(id: string): Promise<Order> {
      const previous = await getOrder(id)
      if (!previous) throw new OrderError("order_not_found", "Pesanan tidak ditemukan.")
      if (!REORDERABLE.includes(previous.status)) {
        throw new OrderError("cannot_reorder", "Pesanan ini masih berjalan atau sudah selesai, jadi tidak perlu dibuat ulang.", previous)
      }
      return createOrder({ sku: previous.sku, customerNo: previous.customerNo, zoneId: previous.zoneId })
    },

    /**
     * Every order, newest first, for the admin pages. Applies payment deadlines but never asks the supplier:
     * a list of processing orders must not turn into one supplier call per row.
     */
    async listOrders(): Promise<Order[]> {
      const at = now()
      const orders = await Promise.all(
        store.all().map(async (order) => {
          const deadline = order.status === "DRAFT" ? order.expiresAt : order.status === "MENUNGGU_PEMBAYARAN" ? order.payment?.expiresAt : undefined
          return deadline !== undefined && at >= deadline ? ((await getOrder(order.id)) ?? order) : order
        })
      )
      return orders.sort((a, b) => b.createdAt - a.createdAt)
    },

    /** Records that an admin sent the money back. It moves no money and does not change the order status. */
    async recordRefund(id: string, input: { reference: string; recordedBy: string }): Promise<Order> {
      return store.withLock(id, async () => {
        const order = requireOrder(id)
        if (order.status !== "REFUND_DIPROSES") throw new OrderError("refund_not_due", "Pesanan ini tidak sedang menunggu refund.", order)
        if (order.refund) throw new OrderError("refund_already_recorded", "Refund pesanan ini sudah dicatat sebelumnya.", order)
        const at = now()
        const updated: Order = { ...order, refund: { ...input, sentAt: at }, updatedAt: at }
        store.save(updated)
        return updated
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
