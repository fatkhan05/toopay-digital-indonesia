import type { PaymentFeeRule } from "@/lib/orders/pricing"

// [KONFIRMASI] Final list and per-method fees depend on the payment gateway contract.
// The fees below are examples so the checkout can be tested; the UI marks them while the gateway is a mock.
// Logos are pending: see public/icons/README.md. Until then the names render as text.
// No retail outlet (minimarket) method yet: add one here with kind "retail" once the partner offers it.
export type PaymentMethodKind = "qris" | "va" | "ewallet"

export type PaymentMethod = {
  id: "qris" | "bca" | "bri" | "mandiri" | "bni" | "gopay" | "ovo" | "dana"
  name: string
  kind: PaymentMethodKind
  fee: PaymentFeeRule
}

const VA_FEE: PaymentFeeRule = { kind: "flat", amount: 2_000 }
const EWALLET_FEE: PaymentFeeRule = { kind: "percent", basisPoints: 150 }

export const paymentMethods: readonly PaymentMethod[] = [
  { id: "qris", name: "QRIS", kind: "qris", fee: { kind: "flat", amount: 0 } },
  { id: "bca", name: "BCA", kind: "va", fee: VA_FEE },
  { id: "bri", name: "BRI", kind: "va", fee: VA_FEE },
  { id: "mandiri", name: "Mandiri", kind: "va", fee: VA_FEE },
  { id: "bni", name: "BNI", kind: "va", fee: VA_FEE },
  { id: "gopay", name: "GoPay", kind: "ewallet", fee: EWALLET_FEE },
  { id: "ovo", name: "OVO", kind: "ewallet", fee: EWALLET_FEE },
  { id: "dana", name: "DANA", kind: "ewallet", fee: EWALLET_FEE },
]

export type PaymentMethodId = PaymentMethod["id"]

export const PAYMENT_METHOD_IDS = paymentMethods.map((method) => method.id) as [PaymentMethodId, ...PaymentMethodId[]]

export const PAYMENT_GROUPS: { kind: PaymentMethodKind; label: string }[] = [
  { kind: "qris", label: "QRIS" },
  { kind: "va", label: "Virtual Account" },
  { kind: "ewallet", label: "E-Wallet" },
]

export function getPaymentMethod(id: string): PaymentMethod | undefined {
  return paymentMethods.find((method) => method.id === id)
}

/** "Gratis", "+Rp 2.000" or "+1,5%": the label next to each method at checkout. */
export function feeLabel(rule: PaymentFeeRule): string {
  if (rule.kind === "percent") return `+${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(rule.basisPoints / 100)}%`
  if (rule.amount === 0) return "Gratis"
  return `+${new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(rule.amount)}`
}
