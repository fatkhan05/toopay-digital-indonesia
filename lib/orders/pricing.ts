// Prices are always computed on the server from supplier data. The client never sends an amount
// that is trusted: the total it displayed is only compared, to warn the buyer when it changed.
// Client-safe: the checkout uses the same functions to preview the total before the server confirms it.
//
//   total = price + penalty + adminFee - discount + paymentFee

export type Quote = {
  /** Product price, or the bill amount without late fees. */
  price: number
  /** Late fees on a postpaid bill. */
  penalty: number
  adminFee: number
  /** Promo discount. Only ever reduces the product price. */
  discount: number
  /** Fee for the chosen payment method, known once a method is picked. */
  paymentFee: number
  total: number
}

export type QuoteParts = { price: number } & Partial<Omit<Quote, "price" | "total">>

function assertRupiah(value: number, field: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${field} must be a non-negative whole rupiah amount, got ${value}`)
  }
}

export function buildQuote({ price, penalty = 0, adminFee = 0, discount = 0, paymentFee = 0 }: QuoteParts): Quote {
  assertRupiah(price, "price")
  assertRupiah(penalty, "penalty")
  assertRupiah(adminFee, "adminFee")
  assertRupiah(discount, "discount")
  assertRupiah(paymentFee, "paymentFee")
  if (price === 0) throw new RangeError("price must be greater than zero")
  if (discount > price) throw new RangeError("discount cannot exceed the product price")
  return { price, penalty, adminFee, discount, paymentFee, total: price + penalty + adminFee - discount + paymentFee }
}

export function quoteFromProduct(product: { price: number; adminFee: number }): Quote {
  return buildQuote({ price: product.price, adminFee: product.adminFee })
}

export function quoteFromBill(bill: { amount: number; penalty: number; adminFee: number }): Quote {
  return buildQuote({ price: bill.amount, penalty: bill.penalty, adminFee: bill.adminFee })
}

/** What the buyer owes for the item itself: the base promo minimums are measured against. */
export function subtotal(quote: Pick<Quote, "price" | "penalty" | "adminFee">): number {
  return quote.price + quote.penalty + quote.adminFee
}

export type PaymentFeeRule = { kind: "flat"; amount: number } | { kind: "percent"; basisPoints: number }

/** Fee for a payment method. Percent fees apply to the amount after discount and are rounded up to whole rupiah. */
export function paymentFeeFor(rule: PaymentFeeRule, amount: number): number {
  if (rule.kind === "flat") return rule.amount
  return Math.ceil((amount * rule.basisPoints) / 10_000)
}

/** Recomputes discount and payment fee on top of the item price. */
export function withAdjustments(base: Quote, { discount = 0, fee }: { discount?: number; fee?: PaymentFeeRule }): Quote {
  const beforeFee = subtotal(base) - discount
  return buildQuote({ ...base, discount, paymentFee: fee ? paymentFeeFor(fee, beforeFee) : 0 })
}

export function sameQuote(a: Quote, b: Quote): boolean {
  return (
    a.price === b.price &&
    a.penalty === b.penalty &&
    a.adminFee === b.adminFee &&
    a.discount === b.discount &&
    a.paymentFee === b.paymentFee &&
    a.total === b.total
  )
}

export type PriceChange = { previousTotal: number; currentTotal: number; difference: number }

/** Null when the buyer is about to pay what they were shown. */
export function detectPriceChange(shownTotal: number, current: Quote): PriceChange | null {
  if (shownTotal === current.total) return null
  return { previousTotal: shownTotal, currentTotal: current.total, difference: current.total - shownTotal }
}
