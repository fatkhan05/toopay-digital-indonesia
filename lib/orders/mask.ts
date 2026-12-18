/** "081234565678" -> "0812****5678". Used wherever an order is shown to someone who only proved part of it. */
export function maskNumber(value: string): string {
  const digits = value.replace(/\D/g, "")
  if (digits.length <= 8) return `${digits.slice(0, 2)}****${digits.slice(-2)}`
  return `${digits.slice(0, 4)}****${digits.slice(-4)}`
}

/** Last four characters of an order ID, used with a phone number to look an order up. */
export function orderIdSuffix(orderId: string): string {
  return orderId.slice(-4).toLowerCase()
}
