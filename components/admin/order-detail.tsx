import { CopyTextButton } from "@/components/order/copy-text-button"
import { PriceBreakdown } from "@/components/order/price-breakdown"
import { StatusBadge } from "@/components/order/status-badge"
import type { AdminOrderDetail } from "@/lib/admin/view"
import { formatDateTime, formatRupiah } from "@/lib/format"
import { STATUS_DISPLAY } from "@/lib/orders/status"
import { RefundForm } from "./refund-form"

export function OrderDetail({ order }: { order: AdminOrderDetail }) {
  return (
    <>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-2xl leading-tight font-extrabold tracking-tight text-ink sm:text-3xl">{order.productLabel}</h1>
        <StatusBadge status={order.status} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <p className="font-mono text-sm break-all text-ink-muted">{order.id}</p>
        <CopyTextButton value={order.id} label="Nomor pesanan" />
      </div>

      <div className="mt-6 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-6">
        <div className="flex flex-col gap-4">
          <NextStep order={order} />
          <section aria-labelledby="data-title" className="rounded-card border border-line bg-white p-5 sm:p-6">
            <h2 id="data-title" className="text-lg font-bold text-ink">
              Pembeli dan transaksi
            </h2>
            <dl className="mt-3 grid gap-x-6 gap-y-3 text-[15px] sm:grid-cols-2">
              <Row label="Nomor tujuan">{order.customerNoMasked}</Row>
              <Row label="Nama pelanggan">{order.customerName}</Row>
              <Row label="WhatsApp untuk struk">{order.contactPhone}</Row>
              <Row label="Email untuk struk">{order.contactEmail}</Row>
              <Row label="Metode bayar">{order.payment?.methodName}</Row>
              <Row label="Referensi pembayaran">{order.payment?.reference}</Row>
              <Row label="Kode produk">{order.sku}</Row>
              <Row label="Token/SN">{order.supplier.hasSerialNumber ? "Sudah ada, tampil di struk pembeli" : undefined}</Row>
              <Row label="Pesan supplier">{order.supplier.message}</Row>
            </dl>
          </section>
          <section aria-labelledby="riwayat-title" className="rounded-card border border-line bg-white p-5 sm:p-6">
            <h2 id="riwayat-title" className="text-lg font-bold text-ink">
              Riwayat status
            </h2>
            <ol className="mt-3 flex flex-col gap-2 text-[15px]">
              {order.history.map((entry, index) => (
                <HistoryRow key={index} at={entry.at}>
                  {STATUS_DISPLAY[entry.status].label}
                </HistoryRow>
              ))}
              {order.refund && <HistoryRow at={order.refund.sentAt}>Refund dicatat terkirim oleh {order.refund.recordedBy}</HistoryRow>}
            </ol>
          </section>
        </div>
        <section aria-labelledby="biaya-title" className="rounded-card border border-line bg-white p-5 sm:p-6">
          <h2 id="biaya-title" className="mb-4 text-lg font-bold text-ink">
            Rincian biaya
          </h2>
          <PriceBreakdown quote={order.quote} methodName={order.payment?.methodName} promoCode={order.promoCode} totalLabel={order.paidAt ? "Total dibayar" : "Total"} />
        </section>
      </div>
    </>
  )
}

/** The decision this page exists for, above the facts. Orders that need nothing do not get a box. */
function NextStep({ order }: { order: AdminOrderDetail }) {
  if (order.refund) {
    return (
      <section aria-labelledby="langkah-title" className="rounded-card bg-success-soft p-5 sm:p-6">
        <h2 id="langkah-title" className="text-lg font-bold text-ink">
          Refund sudah dikirim
        </h2>
        <p className="mt-1.5 text-[15px] break-words text-ink">
          Referensi <strong>{order.refund.reference}</strong>, dicatat {formatDateTime(order.refund.sentAt)}.
        </p>
      </section>
    )
  }
  if (order.attention === "refund") {
    return (
      <section aria-labelledby="langkah-title" className="rounded-card border border-pending/40 bg-white p-5 sm:p-6">
        <h2 id="langkah-title" className="text-lg font-bold text-ink">
          Kembalikan {formatRupiah(order.total)} ke pembeli
        </h2>
        <p className="mt-1.5 text-[15px] leading-relaxed text-ink-muted">
          Kirim dulu uangnya lewat bank atau payment gateway, lalu catat di sini. Tombol di bawah hanya mencatat, tidak memindahkan uang, dan catatannya tidak bisa diubah.
        </p>
        <RefundForm orderId={order.id} />
      </section>
    )
  }
  if (order.attention === "slow") {
    return (
      <section aria-labelledby="langkah-title" className="rounded-card border border-pending/40 bg-white p-5 sm:p-6">
        <h2 id="langkah-title" className="text-lg font-bold text-ink">
          Supplier belum menjawab
        </h2>
        <p className="mt-1.5 text-[15px] leading-relaxed text-ink-muted">
          Status ditanyakan ke supplier setiap kali halaman ini dibuka. Kalau tetap diproses, cek transaksinya di dashboard supplier. Jangan refund sebelum hasilnya pasti.
        </p>
      </section>
    )
  }
  return null
}

function Row({ label, children }: { label: string; children?: React.ReactNode }) {
  if (!children) return null
  return (
    <div className="min-w-0">
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className="mt-0.5 font-semibold break-words text-ink">{children}</dd>
    </div>
  )
}

function HistoryRow({ at, children }: { at: string; children: React.ReactNode }) {
  return (
    <li className="flex flex-col sm:flex-row sm:justify-between sm:gap-4">
      <span className="min-w-0 font-semibold break-words text-ink">{children}</span>
      <time dateTime={at} className="shrink-0 text-ink-muted">
        {formatDateTime(at)}
      </time>
    </li>
  )
}
