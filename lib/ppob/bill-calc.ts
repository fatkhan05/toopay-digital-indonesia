import type { Bill, BillLine } from "./types"

// Postpaid bill arithmetic, shared by the mock supplier and its tests. A real supplier returns these
// amounts itself; this file only decides how the mock builds them.

export type BillMonth = { period: string; amount: number; overdue: boolean }

export type BillRule = {
  adminFee: number
  /** "month": admin fee charged for every billing month, as PLN and PDAM do. "payment": once. */
  per: "month" | "payment"
  /** Late fee added to each overdue month. */
  penaltyPerOverdueMonth: number
}

const monthYear = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" })

/** Year and month (0-11) in Jakarta, so a bill period never depends on the server's time zone. */
function jakartaMonth(now: Date): { year: number; month: number } {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jakarta", year: "numeric", month: "numeric" }).formatToParts(now)
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value)
  return { year: get("year"), month: get("month") - 1 }
}

/**
 * Month names for a bill. "past" ends with the current month (arrears, oldest first);
 * "ahead" starts with it (BPJS paid in advance).
 */
export function billingPeriods(now: Date, count: number, direction: "past" | "ahead"): string[] {
  const { year, month } = jakartaMonth(now)
  const first = direction === "past" ? month - (count - 1) : month
  return Array.from({ length: count }, (_, index) => monthYear.format(new Date(Date.UTC(year, first + index, 1))))
}

/** "Desember 2026", "Oktober – Desember 2026" or "Desember 2026 – Februari 2027". */
export function periodRange(periods: string[]): string {
  if (periods.length === 0) return ""
  const first = periods[0]
  const last = periods[periods.length - 1]
  if (periods.length === 1) return first
  const firstYear = first.split(" ").at(-1)
  const lastYear = last.split(" ").at(-1)
  return firstYear === lastYear ? `${first.split(" ")[0]} – ${last}` : `${first} – ${last}`
}

export function computeBill(sku: string, months: BillMonth[], rule: BillRule): Bill {
  if (months.length === 0) throw new RangeError("a bill needs at least one month")
  const lines: BillLine[] = months.map((month) => ({
    period: month.period,
    amount: month.amount,
    penalty: month.overdue ? rule.penaltyPerOverdueMonth : 0,
  }))
  const amount = lines.reduce((sum, line) => sum + line.amount, 0)
  const penalty = lines.reduce((sum, line) => sum + line.penalty, 0)
  const adminFee = rule.per === "month" ? rule.adminFee * lines.length : rule.adminFee
  return { sku, period: periodRange(lines.map((line) => line.period)), lines, amount, penalty, adminFee }
}

export function billTotal(bill: Pick<Bill, "amount" | "penalty" | "adminFee">): number {
  return bill.amount + bill.penalty + bill.adminFee
}

