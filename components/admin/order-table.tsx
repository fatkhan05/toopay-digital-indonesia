import Link from "next/link"
import { StatusBadge } from "@/components/order/status-badge"
import { adminOrderPath } from "@/lib/admin/paths"
import type { AdminOrderRow } from "@/lib/admin/view"
import { formatDateTime, formatRupiah } from "@/lib/format"

const NOTE = { refund: "Refund belum dikirim", slow: "Lebih dari 5 menit" } as const

function RowNote({ row }: { row: AdminOrderRow }) {
  if (row.attention) return <p className="mt-1.5 text-[13px] font-semibold text-pending">{NOTE[row.attention]}</p>
  if (row.refundSent) return <p className="mt-1.5 text-[13px] font-semibold text-success">Refund sudah dikirim</p>
  return null
}

/** One grid for both sizes: stacked rows on a phone, aligned columns from lg up. */
export function OrderTable({ rows, label }: { rows: AdminOrderRow[]; label: string }) {
  return (
    <ul aria-label={label} className="divide-y divide-line overflow-hidden rounded-card border border-line bg-white" data-testid="admin-orders">
      {rows.map((row) => (
        <li
          key={row.id}
          className="relative grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 px-4 py-4 transition-colors hover:bg-brand-soft lg:grid-cols-[190px_minmax(0,1fr)_110px_250px] lg:items-center lg:px-5"
        >
          <div className="col-span-2 lg:col-span-1">
            <StatusBadge status={row.status} />
            <RowNote row={row} />
          </div>
          <div className="min-w-0">
            {/* The link covers the row, so the whole row is one tap target with one accessible name. */}
            <Link
              href={adminOrderPath(row.id)}
              className="font-bold break-words text-ink after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-solid focus-visible:after:outline-3 focus-visible:after:-outline-offset-3 focus-visible:after:outline-brand"
            >
              {row.productLabel}
            </Link>
            <p className="mt-0.5 text-sm text-ink-muted">
              {row.customerNoMasked}, pesanan <span className="font-mono">…{row.id.slice(-4)}</span>
            </p>
          </div>
          <p className="text-right font-bold text-ink">{formatRupiah(row.total)}</p>
          <p className="col-span-2 text-sm text-ink-muted lg:col-span-1 lg:text-right">
            <time dateTime={row.paidAt ?? row.createdAt}>
              {row.paidAt ? "Dibayar" : "Dibuat"} {formatDateTime(row.paidAt ?? row.createdAt)}
            </time>
          </p>
        </li>
      ))}
    </ul>
  )
}

export function EmptyState({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-card border border-line bg-white p-6">
      <h2 className="text-lg font-bold text-ink">{title}</h2>
      <p className="mt-1.5 max-w-xl text-[15px] leading-relaxed text-ink-muted">{children}</p>
    </div>
  )
}
