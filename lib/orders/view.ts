import { getPaymentMethod } from "@/data/payment-methods"
import type { Order, OrderView } from "./types"

const iso = (value: number) => new Date(value).toISOString()

/** Shape sent to whoever holds the full order ID. The serial number appears only once the order succeeded. */
export function toOrderView(order: Order, now: number = Date.now()): OrderView {
  const method = order.payment ? getPaymentMethod(order.payment.method) : undefined

  return {
    id: order.id,
    status: order.status,
    sku: order.sku,
    serviceSlug: order.serviceSlug,
    kind: order.kind,
    productLabel: order.productLabel,
    customerNo: order.customerNo,
    zoneId: order.zoneId,
    customerName: order.customerName,
    details: order.details,
    billLines: order.billLines,
    quote: order.quote,
    promoCode: order.promo?.code,
    contactPhone: order.contactPhone,
    contactEmail: order.contactEmail,
    payment:
      order.payment && method
        ? {
            method: order.payment.method,
            methodName: method.name,
            methodKind: method.kind,
            reference: order.payment.reference,
            instructions: order.payment.instructions,
            expiresAt: iso(order.payment.expiresAt),
          }
        : undefined,
    serialNumber: order.status === "BERHASIL" ? order.supplier?.serialNumber : undefined,
    supplierMessage: order.status === "REFUND_DIPROSES" ? order.supplier?.message : undefined,
    createdAt: iso(order.createdAt),
    draftExpiresAt: iso(order.expiresAt),
    paidAt: order.paidAt ? iso(order.paidAt) : undefined,
    finishedAt: order.finishedAt ? iso(order.finishedAt) : undefined,
    serverNow: iso(now),
  }
}
