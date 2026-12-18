// Client-safe helpers for the status page: when processing counts as slow, and what a message to CS says.
// Messages to CS carry the order ID and product only: never the token, serial number or customer number.

/** A DIPROSES order this long after payment gets an explanation and a CS button. */
export const PROCESSING_SLOW_AFTER_MS = 5 * 60_000

export function isProcessingSlow(paidAt: string | undefined, now: number): boolean {
  return paidAt !== undefined && now - Date.parse(paidAt) >= PROCESSING_SLOW_AFTER_MS
}

type OrderRef = { id: string; productLabel: string }

export function reportProblemMessage(order: OrderRef, siteName: string): string {
  return `Halo CS ${siteName}, saya mau melaporkan masalah pada pesanan ${order.id} (${order.productLabel}).`
}

export function slowProcessingMessage(order: OrderRef, siteName: string): string {
  return `Halo CS ${siteName}, pesanan ${order.id} (${order.productLabel}) sudah dibayar tetapi masih diproses lebih dari 5 menit.`
}

export function askAboutOrderMessage(order: OrderRef, siteName: string): string {
  return `Halo CS ${siteName}, saya mau menanyakan pesanan ${order.id} (${order.productLabel}).`
}
