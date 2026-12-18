// Prices are always computed on the server from supplier data. The client never sends an amount
// that is trusted: the total it displayed is only compared, to warn the buyer when it changed.

export type Quote = {
  price: number
  adminFee: number
  total: number
}

function assertRupiah(value: number, field: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${field} must be a non-negative whole rupiah amount, got ${value}`)
  }
}

export function buildQuote(price: number, adminFee: number): Quote {
  assertRupiah(price, "price")
  assertRupiah(adminFee, "adminFee")
  if (price === 0) throw new RangeError("price must be greater than zero")
  return { price, adminFee, total: price + adminFee }
}

export function quoteFromProduct(product: { price: number; adminFee: number }): Quote {
  return buildQuote(product.price, product.adminFee)
}

export function quoteFromBill(bill: { amount: number; adminFee: number }): Quote {
  return buildQuote(bill.amount, bill.adminFee)
}

export function sameQuote(a: Quote, b: Quote): boolean {
  return a.price === b.price && a.adminFee === b.adminFee && a.total === b.total
}

export type PriceChange = { previousTotal: number; currentTotal: number; difference: number }

/** Null when the buyer is about to pay what they were shown. */
export function detectPriceChange(shownTotal: number, current: Quote): PriceChange | null {
  if (shownTotal === current.total) return null
  return { previousTotal: shownTotal, currentTotal: current.total, difference: current.total - shownTotal }
}
