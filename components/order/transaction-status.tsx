"use client"

import Link from "next/link"
import { CheckIcon, PrinterIcon } from "lucide-react"
import { cn } from "cn"
import { Button, buttonVariants } from "@/components/ui/button"
import { FlowStepper, type FlowStep } from "@/components/shared/flow-stepper"
import { getWhatsAppUrl, site } from "@/data/site"
import { formatCustomerNumber, formatDateTime } from "@/lib/format"
import type { OrderStatus } from "@/lib/orders/status"
import type { OrderView } from "@/lib/orders/types"
import { CopyTextButton } from "./copy-text-button"
import { OrderDetails, OrderIdRow } from "./order-details"
import { PriceBreakdown } from "./price-breakdown"
import { StatusBadge } from "./status-badge"
import { useOrder } from "./use-order"

const HEADLINE: Partial<Record<OrderStatus, { title: string; body: string }>> = {
  DIPROSES: {
    title: "Pembayaran diterima, pesanan sedang diproses",
    body: "Biasanya selesai dalam hitungan detik sampai beberapa menit. Halaman ini diperbarui otomatis, tidak perlu dimuat ulang.",
  },
  BERHASIL: {
    title: "Transaksi berhasil",
    body: "Simpan struk ini. Nomor pesanan di bawah bisa dipakai untuk cek status kapan saja.",
  },
  REFUND_DIPROSES: {
    title: "Transaksi gagal, dana Anda dikembalikan",
    body: `Pembayaran sudah kami terima, tetapi penyedia gagal memproses pesanan. Dana dikembalikan ke metode pembayaran Anda dalam ${site.refundDays} hari kerja, tanpa perlu mengajukan.`,
  },
  GAGAL: {
    title: "Pembayaran tidak berhasil",
    body: "Pesanan tidak diproses. Kalau saldo atau rekening Anda ternyata terpotong, hubungi CS dengan menyertakan nomor pesanan di bawah.",
  },
  KADALUARSA: {
    title: "Batas waktu pembayaran habis",
    body: "Pesanan dibatalkan dan tidak perlu dibayar. Kalau Anda sempat membayar, hubungi CS dengan menyertakan nomor pesanan di bawah.",
  },
}

function stepsFor(status: OrderStatus): FlowStep[] {
  const paid = status === "DIPROSES" || status === "BERHASIL" || status === "REFUND_DIPROSES"
  return [
    { title: "Pesanan dibuat", state: "done" },
    {
      title: "Pembayaran",
      description: status === "KADALUARSA" ? "Batas waktu habis" : status === "GAGAL" ? "Tidak berhasil" : undefined,
      state: paid ? "done" : status === "GAGAL" || status === "KADALUARSA" ? "failed" : "current",
    },
    {
      title: "Diproses penyedia",
      description: status === "REFUND_DIPROSES" ? "Ditolak penyedia" : undefined,
      state: status === "DIPROSES" ? "current" : status === "BERHASIL" ? "done" : status === "REFUND_DIPROSES" ? "failed" : "upcoming",
    },
    status === "REFUND_DIPROSES"
      ? { title: "Refund diproses", state: "current" }
      : { title: "Selesai", state: status === "BERHASIL" ? "done" : "upcoming" },
  ]
}

export function TransactionStatus({ initial }: { initial: OrderView }) {
  const { order, offline } = useOrder(initial, { poll: (current) => current.status === "DIPROSES", intervalMs: 2_000 })
  const headline = HEADLINE[order.status]
  const success = order.status === "BERHASIL"
  const whatsappUrl = getWhatsAppUrl(`Halo CS ${site.name}, saya mau menanyakan pesanan ${order.id}.`)

  return (
    <div className="flex flex-col gap-4">
      <section aria-labelledby="status-title" className="rounded-card border border-line bg-white p-5 sm:p-8">
        <div className="flex items-start gap-4">
          {success && (
            <span aria-hidden="true" className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-success text-white duration-300 animate-in zoom-in-50">
              <CheckIcon className="size-7" strokeWidth={3} />
            </span>
          )}
          <div className="min-w-0">
            <StatusBadge status={order.status} />
            <h1 id="status-title" className="mt-2 text-2xl leading-tight font-extrabold tracking-tight text-ink sm:text-3xl" aria-live="polite">
              {headline?.title ?? "Status pesanan"}
            </h1>
            {headline && <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-ink-muted">{headline.body}</p>}
            {order.status === "REFUND_DIPROSES" && order.supplierMessage && (
              <p className="mt-2 text-sm text-ink-muted">Keterangan penyedia: {order.supplierMessage}</p>
            )}
            {offline && <p className="mt-2 text-sm font-medium text-pending">Koneksi terputus. Status akan diperbarui saat koneksi kembali.</p>}
          </div>
        </div>

        <FlowStepper steps={stepsFor(order.status)} label="Tahapan transaksi" className="mt-8 print:hidden" />

        <div className="mt-6 flex flex-wrap gap-3 print:hidden">
          {success && (
            <Button type="button" variant="outline" onClick={() => window.print()}>
              <PrinterIcon className="size-4" aria-hidden="true" />
              Simpan / cetak struk
            </Button>
          )}
          {(order.status === "REFUND_DIPROSES" || order.status === "GAGAL" || order.status === "KADALUARSA") && whatsappUrl && (
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}>
              Hubungi CS lewat WhatsApp
            </a>
          )}
          {order.status === "REFUND_DIPROSES" && (
            <Link href="/kebijakan-refund" className={buttonVariants({ variant: "ghost" })}>
              Baca Kebijakan Refund
            </Link>
          )}
          {order.status !== "DIPROSES" && (
            <Link href="/#beli" className={buttonVariants({ variant: success ? "ghost" : "default" })}>
              {success ? "Beli lagi" : "Buat pesanan baru"}
            </Link>
          )}
        </div>
      </section>

      <Receipt order={order} />
    </div>
  )
}

function Receipt({ order }: { order: OrderView }) {
  const isToken = order.kind === "pln"

  return (
    <section
      aria-labelledby="struk-title"
      data-testid="receipt"
      className="mx-auto w-full max-w-xl rounded-card border border-line bg-white p-5 [--struk-bg:var(--canvas)] [--struk-inset:1.25rem] sm:p-8 sm:[--struk-inset:2rem]"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="struk-title" className="text-lg font-extrabold text-ink">
          Struk {site.name}
        </h2>
        <p className="text-[13px] text-ink-muted">{formatDateTime(order.finishedAt ?? order.paidAt ?? order.createdAt)}</p>
      </div>

      {order.serialNumber && (
        <div className={cn("mt-5 rounded-xl p-4", isToken ? "bg-success-soft" : "bg-canvas")}>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-ink-muted">{isToken ? "Token listrik" : "Nomor SN"}</p>
              <p data-testid="serial-number" className="mt-1 font-mono text-lg font-bold tracking-wide break-words text-ink sm:text-2xl">
                {isToken ? formatCustomerNumber(order.serialNumber.replace(/\s/g, "")) : order.serialNumber}
              </p>
            </div>
            <CopyTextButton value={order.serialNumber.replace(/\s/g, "")} label={isToken ? "Token" : "Nomor SN"} />
          </div>
          {isToken && <p className="mt-2 text-[13px] leading-snug text-ink-muted">Masukkan 20 angka ini ke meteran listrik Anda.</p>}
        </div>
      )}

      <div aria-hidden="true" className="struk-divider my-5" />
      <OrderDetails order={order} />
      {order.payment && (
        <dl className="mt-2 grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] gap-x-4 gap-y-2 text-[15px]">
          <dt className="text-ink-muted">Metode bayar</dt>
          <dd className="font-semibold text-ink">{order.payment.methodName}</dd>
        </dl>
      )}
      <div aria-hidden="true" className="struk-divider my-5" />
      <PriceBreakdown quote={order.quote} totalLabel={order.status === "BERHASIL" || order.status === "DIPROSES" ? "Total dibayar" : "Total"} />
      <OrderIdRow id={order.id} className="mt-5" />
    </section>
  )
}
