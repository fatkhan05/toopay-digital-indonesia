import { cn } from "cn"
import { formatRupiah } from "@/lib/format"
import type { Quote } from "@/lib/orders/pricing"

/** Price, admin fee and total, split by the receipt divider: the motif that marks every money total. */
export function PriceBreakdown({ quote, totalLabel = "Total bayar", className }: { quote: Quote; totalLabel?: string; className?: string }) {
  return (
    <div className={className}>
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-[15px]">
        <dt className="text-ink-muted">Harga</dt>
        <dd className="text-right font-semibold text-ink">{formatRupiah(quote.price)}</dd>
        <dt className="text-ink-muted">Biaya admin</dt>
        <dd className="text-right font-semibold text-ink">{quote.adminFee === 0 ? "Gratis" : formatRupiah(quote.adminFee)}</dd>
      </dl>
      <div aria-hidden="true" className="struk-divider my-4" />
      <div className={cn("flex items-baseline justify-between gap-4")}>
        <p className="text-base font-bold text-ink">{totalLabel}</p>
        <p className="text-2xl font-extrabold tracking-tight text-ink">{formatRupiah(quote.total)}</p>
      </div>
    </div>
  )
}
