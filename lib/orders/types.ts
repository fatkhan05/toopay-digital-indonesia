import type { PaymentMethodId, PaymentMethodKind } from "@/data/payment-methods"
import type { ServiceSlug } from "@/data/products"
import type { BillLine, BillType, ProductCategory } from "@/lib/ppob/types"
import type { Quote } from "./pricing"
import type { OrderStatus } from "./status"

export type OrderKind = ProductCategory | "bill"

export type Detail = { label: string; value: string }

export type PaymentInstructions =
  | { kind: "qris"; qrString: string }
  | { kind: "va"; bankName: string; accountNumber: string }
  /** appUrl opens the wallet app (deeplink); qrString is the fallback for paying from another phone. */
  | { kind: "ewallet"; walletName: string; appUrl: string; qrString: string }

/** Internal record. Never sent to the browser as is: see OrderView and OrderSummary. */
export type Order = {
  id: string
  status: OrderStatus
  sku: string
  serviceSlug: ServiceSlug
  kind: OrderKind
  billType?: BillType
  productLabel: string
  customerNo: string
  /** Game zone or server, when the game needs one. */
  zoneId?: string
  customerName?: string
  details: Detail[]
  /** Monthly lines of a postpaid bill, for the breakdown on checkout and the receipt. */
  billLines?: BillLine[]
  quote: Quote
  promo?: { code: string; discount: number }
  /** WhatsApp number for the receipt. Also lets cek-status find orders whose customer number is not a phone. */
  contactPhone?: string
  contactEmail?: string
  payment?: {
    method: PaymentMethodId
    reference: string
    instructions: PaymentInstructions
    expiresAt: number
    /** Key of the confirm request that created this payment: a retry with the same key is a replay, not a new payment. */
    idempotencyKey: string
  }
  supplier?: {
    submitted: boolean
    serialNumber?: string
    message?: string
  }
  /** Final statuses a receipt or refund notice was already sent for, so a re-read never sends twice. */
  notified?: OrderStatus[]
  createdAt: number
  updatedAt: number
  /** Deadline for confirming a DRAFT order. */
  expiresAt: number
  paidAt?: number
  finishedAt?: number
  history: { status: OrderStatus; at: number }[]
  /** Set by an admin once the money was sent back. The order itself stays REFUND_DIPROSES. */
  refund?: RefundRecord
}

export type RefundRecord = {
  sentAt: number
  /** Transfer or gateway reference, so the refund can be traced. */
  reference: string
  /** Email of the admin who recorded it. */
  recordedBy: string
}

/** What the holder of the full order ID sees: checkout, payment and receipt pages. */
export type OrderView = {
  id: string
  status: OrderStatus
  sku: string
  serviceSlug: ServiceSlug
  kind: OrderKind
  productLabel: string
  customerNo: string
  zoneId?: string
  customerName?: string
  details: Detail[]
  billLines?: BillLine[]
  quote: Quote
  promoCode?: string
  contactPhone?: string
  contactEmail?: string
  payment?: {
    method: PaymentMethodId
    methodName: string
    methodKind: PaymentMethodKind
    reference: string
    instructions: PaymentInstructions
    expiresAt: string
  }
  /** Token (PLN) or supplier serial number. Present only once the order succeeded. */
  serialNumber?: string
  supplierMessage?: string
  createdAt: string
  draftExpiresAt: string
  paidAt?: string
  finishedAt?: string
  /** Lets the client correct its countdown for clock skew. */
  serverNow: string
}

/** What cek-status returns: masked number, no token or serial number. */
export type OrderSummary = {
  idSuffix: string
  status: OrderStatus
  productLabel: string
  customerNoMasked: string
  total: number
  createdAt: string
  /** Only when the visitor typed the full order ID, so they already hold access to the receipt. */
  receiptPath?: string
}
