import { cn } from "cn"
import { BillBreakdown } from "@/components/home/widget/bill-breakdown"
import type { OrderView } from "@/lib/orders/types"
import { CopyTextButton } from "./copy-text-button"

/** Product and destination: what the buyer must recognise before paying, and what the receipt repeats. */
export function OrderDetails({ order, className }: { order: OrderView; className?: string }) {
  const nameLabel = order.kind === "game" ? "Nickname" : order.kind === "ewallet" ? "Nama akun" : "Nama pelanggan"
  return (
    <div className={className}>
      <p className="text-lg leading-snug font-extrabold text-ink">{order.productLabel}</p>
      <dl className="mt-3 grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-4 gap-y-2 text-[15px]">
        {order.customerName && (
          <>
            <dt className="text-ink-muted">{nameLabel}</dt>
            <dd className="font-bold break-words text-ink">{order.customerName}</dd>
          </>
        )}
        {order.details.map((detail) => (
          <DetailRow key={detail.label} label={detail.label} value={detail.value} />
        ))}
      </dl>
      {order.billLines && order.billLines.length > 1 && (
        <BillBreakdown monthsOnly className="mt-4 rounded-xl bg-canvas p-3 sm:p-4" bill={{ lines: order.billLines, penalty: order.quote.penalty, adminFee: order.quote.adminFee }} />
      )}
    </div>
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-ink-muted">{label}</dt>
      <dd className="font-semibold break-words text-ink">{value}</dd>
    </>
  )
}

/** The order ID is the buyer's key to this order: show it whole, copyable, with how to use it. */
export function OrderIdRow({ id, className }: { id: string; className?: string }) {
  return (
    <div className={cn("rounded-xl bg-canvas p-3 sm:p-4", className)}>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-ink-muted">Nomor pesanan</p>
          <p className="mt-0.5 font-mono text-sm font-semibold break-all text-ink">{id}</p>
        </div>
        <CopyTextButton value={id} label="Nomor pesanan" />
      </div>
      <p className="mt-2 text-[13px] leading-snug text-ink-muted print:hidden">
        Simpan nomor ini untuk cek status. Bisa juga pakai nomor HP + 4 karakter terakhir:{" "}
        <span className="font-mono font-bold text-ink">{id.slice(-4)}</span>
      </p>
    </div>
  )
}
