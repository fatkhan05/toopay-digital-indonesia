import { getPaymentMethod } from "@/data/payment-methods"
import { maskNumber } from "@/lib/orders/mask"
import type { Quote } from "@/lib/orders/pricing"
import { isOrderStatus, type OrderStatus } from "@/lib/orders/status"
import { PROCESSING_SLOW_AFTER_MS } from "@/lib/orders/support"
import type { Order } from "@/lib/orders/types"
import { normalizePhone } from "@/lib/operators"

// What admin pages may show. Customer numbers stay masked and the token or serial number is left out:
// it appears only on the buyer's receipt.

export type AttentionReason = "refund" | "slow"

export type AdminOrderRow = {
  id: string
  status: OrderStatus
  productLabel: string
  customerNoMasked: string
  total: number
  createdAt: string
  paidAt?: string
  attention: AttentionReason | null
  refundSent: boolean
}

export type AdminOrderDetail = AdminOrderRow & {
  sku: string
  customerName?: string
  contactPhone?: string
  contactEmail?: string
  quote: Quote
  promoCode?: string
  payment?: { methodName: string; reference: string }
  supplier: { submitted: boolean; hasSerialNumber: boolean; message?: string }
  history: { status: OrderStatus; at: string }[]
  refund?: { sentAt: string; reference: string; recordedBy: string }
}

const iso = (at: number) => new Date(at).toISOString()

/** Paid orders that need a person: money to send back, or a supplier that has not answered in time. */
export function attentionReason(order: Order, now: number): AttentionReason | null {
  if (order.status === "REFUND_DIPROSES") return order.refund ? null : "refund"
  if (order.status === "DIPROSES" && order.paidAt !== undefined && now - order.paidAt >= PROCESSING_SLOW_AFTER_MS) return "slow"
  return null
}

export function toAdminRow(order: Order, now: number): AdminOrderRow {
  return {
    id: order.id,
    status: order.status,
    productLabel: order.productLabel,
    customerNoMasked: maskNumber(order.customerNo),
    total: order.quote.total,
    createdAt: iso(order.createdAt),
    paidAt: order.paidAt === undefined ? undefined : iso(order.paidAt),
    attention: attentionReason(order, now),
    refundSent: order.refund !== undefined,
  }
}

export function toAdminDetail(order: Order, now: number): AdminOrderDetail {
  return {
    ...toAdminRow(order, now),
    sku: order.sku,
    customerName: order.customerName,
    contactPhone: order.contactPhone,
    contactEmail: order.contactEmail,
    quote: order.quote,
    promoCode: order.promo?.code,
    payment: order.payment && {
      methodName: getPaymentMethod(order.payment.method)?.name ?? order.payment.method,
      reference: order.payment.reference,
    },
    supplier: {
      submitted: order.supplier?.submitted ?? false,
      hasSerialNumber: Boolean(order.supplier?.serialNumber),
      message: order.supplier?.message,
    },
    history: order.history.map((entry) => ({ status: entry.status, at: iso(entry.at) })),
    refund: order.refund && { ...order.refund, sentAt: iso(order.refund.sentAt) },
  }
}

/** Longest-waiting first, because that buyer has been without their money or product the longest. */
export function attentionQueue(orders: Order[], now: number): AdminOrderRow[] {
  return orders
    .filter((order) => attentionReason(order, now) !== null)
    .sort((a, b) => (a.paidAt ?? a.createdAt) - (b.paidAt ?? b.createdAt))
    .map((order) => toAdminRow(order, now))
}

export const PAGE_SIZE = 25

export function pageOfOrders(orders: Order[], filter: { status?: string; page?: string }, now: number) {
  const status = isOrderStatus(filter.status) ? filter.status : undefined
  const matching = status ? orders.filter((order) => order.status === status) : orders
  const pages = Math.max(1, Math.ceil(matching.length / PAGE_SIZE))
  const requested = Number.parseInt(filter.page ?? "1", 10)
  const page = Math.min(pages, Math.max(1, Number.isNaN(requested) ? 1 : requested))
  const rows = matching.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((order) => toAdminRow(order, now))
  return { rows, status, page, pages, total: matching.length }
}

/** Matches a full order number, its last four characters, or a full phone or customer number. */
export function findOrders(orders: Order[], rawQuery: string): Order[] {
  const query = rawQuery.trim().toLowerCase()
  if (query.length === 4) return orders.filter((order) => order.id.endsWith(query))
  if (query.length === 36) return orders.filter((order) => order.id === query)
  const digits = query.replace(/[\s.-]/g, "")
  if (!/^\+?\d{6,20}$/.test(digits)) return []
  const phone = normalizePhone(digits)
  return orders.filter((order) => [digits, phone].some((value) => order.customerNo === value || order.contactPhone === value))
}
