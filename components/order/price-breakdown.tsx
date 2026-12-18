import { formatRupiah } from "@/lib/format"
import type { Quote } from "@/lib/orders/pricing"

type Props = {
  quote: Quote
  totalLabel?: string
  /** "Tagihan" for bills, "Harga" otherwise. */
  priceLabel?: string
  /** Name of the chosen payment method; its fee row shows once one is picked. */
  methodName?: string
  promoCode?: string
  className?: string
}

/** Price, fees, discount and total, split by the receipt divider: the motif that marks every money total. */
export function PriceBreakdown({ quote, totalLabel = "Total bayar", priceLabel = "Harga", methodName, promoCode, className }: Props) {
  return (
    <div className={className}>
      <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 text-[15px]">
        <dt className="text-ink-muted">{priceLabel}</dt>
        <dd className="text-right font-semibold text-ink">{formatRupiah(quote.price)}</dd>
        {quote.penalty > 0 && (
          <>
            <dt className="text-ink-muted">Denda keterlambatan</dt>
            <dd className="text-right font-semibold text-ink">{formatRupiah(quote.penalty)}</dd>
          </>
        )}
        <dt className="text-ink-muted">Biaya admin</dt>
        <dd className="text-right font-semibold text-ink">{quote.adminFee === 0 ? "Gratis" : formatRupiah(quote.adminFee)}</dd>
        {quote.discount > 0 && (
          <>
            <dt className="text-ink-muted">Diskon{promoCode ? ` (${promoCode})` : ""}</dt>
            <dd className="text-right font-semibold text-success">−{formatRupiah(quote.discount)}</dd>
          </>
        )}
        {(methodName || quote.paymentFee > 0) && (
          <>
            <dt className="text-ink-muted">Biaya {methodName ?? "pembayaran"}</dt>
            <dd className="text-right font-semibold text-ink">{quote.paymentFee === 0 ? "Gratis" : formatRupiah(quote.paymentFee)}</dd>
          </>
        )}
      </dl>
      <div aria-hidden="true" className="struk-divider my-4" />
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-base font-bold text-ink">{totalLabel}</p>
        <p data-testid="total" className="text-2xl font-extrabold tracking-tight text-ink">
          {formatRupiah(quote.total)}
        </p>
      </div>
    </div>
  )
}
