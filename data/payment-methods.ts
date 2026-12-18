// [KONFIRMASI] Final list and any per-method fee depend on the payment gateway contract.
// Logos are pending: see public/icons/README.md. Until then the names render as text.
export type PaymentMethodKind = "qris" | "va" | "ewallet"

export type PaymentMethod = {
  id: "qris" | "bca" | "bri" | "mandiri" | "bni" | "gopay" | "ovo" | "dana"
  name: string
  kind: PaymentMethodKind
}

export const paymentMethods: readonly PaymentMethod[] = [
  { id: "qris", name: "QRIS", kind: "qris" },
  { id: "bca", name: "BCA", kind: "va" },
  { id: "bri", name: "BRI", kind: "va" },
  { id: "mandiri", name: "Mandiri", kind: "va" },
  { id: "bni", name: "BNI", kind: "va" },
  { id: "gopay", name: "GoPay", kind: "ewallet" },
  { id: "ovo", name: "OVO", kind: "ewallet" },
  { id: "dana", name: "DANA", kind: "ewallet" },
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
