import { formatRupiah } from "@/lib/format"
import type { Bill } from "@/lib/ppob/types"
import { cn } from "cn"

type Props = {
  bill: Pick<Bill, "lines" | "penalty" | "adminFee">
  /** Order pages show late fee and admin fee in their own price breakdown, so they list the months only. */
  monthsOnly?: boolean
  className?: string
}

/** Month-by-month bill with late fees and admin fee. The widget and the order pages share it. */
export function BillBreakdown({ bill, monthsOnly = false, className }: Props) {
  return (
    <dl data-testid="bill-breakdown" className={cn("grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1.5 text-[15px]", className)}>
      {bill.lines.map((line) => (
        <div key={line.period} className="contents">
          <dt className="text-ink-muted">Tagihan {line.period}</dt>
          <dd className="text-right font-semibold text-ink">{formatRupiah(line.amount)}</dd>
        </div>
      ))}
      {!monthsOnly && bill.penalty > 0 && (
        <>
          <dt className="text-ink-muted">Denda keterlambatan</dt>
          <dd className="text-right font-semibold text-ink">{formatRupiah(bill.penalty)}</dd>
        </>
      )}
      {!monthsOnly && (
        <>
          <dt className="text-ink-muted">Biaya admin</dt>
          <dd className="text-right font-semibold text-ink">{formatRupiah(bill.adminFee)}</dd>
        </>
      )}
    </dl>
  )
}
