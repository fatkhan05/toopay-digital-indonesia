"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { site } from "@/data/site"
import { formatCountdown, formatCustomerNumber, formatRupiah, formatTime } from "@/lib/format"
import type { OrderView, PaymentInstructions } from "@/lib/orders/types"
import { CopyTextButton } from "./copy-text-button"
import { OrderDetails, OrderIdRow } from "./order-details"
import { PriceBreakdown } from "./price-breakdown"
import { useOrder, useRemaining } from "./use-order"

type Props = {
  initial: OrderView
  isMock: boolean
  /** Dev-only simulator, rendered by the server page. */
  simulator?: React.ReactNode
}

export function PaymentPanel({ initial, isMock, simulator }: Props) {
  const router = useRouter()
  const { order, refresh, offline } = useOrder(initial, { poll: (current) => current.status === "MENUNGGU_PEMBAYARAN", intervalMs: 3_000 })
  const [checkMessage, setCheckMessage] = useState<string | null>(null)
  const payment = order.payment ?? initial.payment
  const remaining = useRemaining(payment?.expiresAt ?? order.serverNow, order.serverNow)
  const deadlinePassed = remaining === 0

  useEffect(() => {
    if (order.status !== "MENUNGGU_PEMBAYARAN") router.replace(`/transaksi/${order.id}`)
  }, [order.status, order.id, router])

  // The server decides expiry; at zero we only ask it for the current state.
  useEffect(() => {
    if (deadlinePassed) void refresh()
  }, [deadlinePassed, refresh])

  async function checkNow() {
    setCheckMessage(null)
    const latest = await refresh()
    if (latest?.status === "MENUNGGU_PEMBAYARAN") {
      setCheckMessage("Belum ada pembayaran masuk. Halaman ini juga memeriksa otomatis setiap beberapa detik.")
    }
  }

  if (!payment) return null
  const minutesLeft = remaining === null ? null : Math.ceil(remaining / 60_000)

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-6">
      <div className="flex flex-col gap-4">
        <section aria-labelledby="batas-title" className="rounded-card bg-pending-soft p-5 sm:p-6">
          <h2 id="batas-title" className="text-[15px] text-ink">
            Selesaikan pembayaran sebelum <strong className="font-extrabold">{formatTime(payment.expiresAt)}</strong>
          </h2>
          <p className="mt-1 font-mono text-4xl font-bold tracking-tight text-pending tabular-nums" aria-hidden="true">
            {remaining === null ? "--:--" : formatCountdown(remaining)}
          </p>
          <p className="sr-only" aria-live="polite">
            {minutesLeft === null ? "" : minutesLeft > 0 ? `Sisa waktu ${minutesLeft} menit` : "Batas waktu habis"}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-ink">Lewat dari batas ini, pesanan dibatalkan otomatis dan tidak perlu dibayar.</p>
        </section>

        <section aria-labelledby="cara-bayar-title" className="rounded-card border border-line bg-white p-5 sm:p-6">
          <h2 id="cara-bayar-title" className="text-base font-bold text-ink">
            Bayar dengan {payment.methodName}
          </h2>

          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-canvas p-3 sm:p-4">
            <div>
              <p className="text-[13px] font-semibold text-ink-muted">Jumlah yang harus dibayar</p>
              <p className="text-2xl font-extrabold tracking-tight text-ink">{formatRupiah(order.quote.total)}</p>
            </div>
            <CopyTextButton value={String(order.quote.total)} label="Jumlah" />
          </div>

          <Instructions instructions={payment.instructions} total={order.quote.total} />

          {isMock && (
            <p className="mt-4 rounded-lg bg-pending-soft px-3 py-2 text-[13px] leading-snug font-medium text-pending">
              Mode uji: nomor dan kode di halaman ini contoh. Tidak ada uang yang ditagih.
            </p>
          )}

          <div className="mt-5 border-t border-line pt-5">
            <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={checkNow}>
              Cek status pembayaran
            </Button>
            <p className="mt-2 text-sm text-ink-muted" aria-live="polite">
              {offline ? "Koneksi terputus. Status akan diperbarui saat koneksi kembali." : (checkMessage ?? "Status diperbarui otomatis setelah pembayaran masuk.")}
            </p>
          </div>
        </section>

        {simulator}
      </div>

      <aside aria-labelledby="ringkasan-title" className="rounded-card border border-line bg-white p-5 [--struk-bg:var(--canvas)] [--struk-inset:1.25rem] sm:p-6 sm:[--struk-inset:1.5rem] lg:sticky lg:top-24">
        <h2 id="ringkasan-title" className="text-sm font-semibold text-ink-muted">
          Ringkasan pesanan
        </h2>
        <OrderDetails order={order} className="mt-1" />
        <PriceBreakdown quote={order.quote} className="mt-5" />
        <OrderIdRow id={order.id} className="mt-5" />
        <p className="mt-4 text-[13px] leading-snug text-ink-muted">
          {site.name} tidak pernah meminta PIN, OTP, atau password m-banking Anda.
        </p>
      </aside>
    </div>
  )
}

function Steps({ items }: { items: string[] }) {
  return (
    <ol className="mt-4 flex flex-col gap-2.5 text-[15px] leading-relaxed text-ink">
      {items.map((item, index) => (
        <li key={item} className="flex gap-3">
          <span aria-hidden="true" className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand">
            {index + 1}
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ol>
  )
}

function Instructions({ instructions, total }: { instructions: PaymentInstructions; total: number }) {
  switch (instructions.kind) {
    case "qris":
      return (
        <>
          <div
            data-placeholder="qris"
            className="mx-auto mt-5 flex aspect-square w-full max-w-[220px] items-center justify-center rounded-2xl border-2 border-dashed border-line-strong bg-white p-4 text-center text-sm font-semibold text-ink-muted"
          >
            [Kode QRIS dari {site.paymentPartner}]
          </div>
          <Steps
            items={[
              "Buka aplikasi m-banking atau e-wallet yang mendukung QRIS.",
              "Pindai kode QR di atas.",
              `Periksa nama merchant dan nominal ${formatRupiah(total)}, lalu bayar.`,
            ]}
          />
        </>
      )
    case "va":
      return (
        <>
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-line p-3 sm:p-4">
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-ink-muted">Nomor Virtual Account {instructions.bankName}</p>
              <p className="font-mono text-lg font-bold tracking-wide text-ink sm:text-xl">{formatCustomerNumber(instructions.accountNumber)}</p>
            </div>
            <CopyTextButton value={instructions.accountNumber} label="Nomor VA" />
          </div>
          <Steps
            items={[
              `Buka m-banking, internet banking, atau ATM ${instructions.bankName}.`,
              "Pilih menu Transfer, lalu Virtual Account.",
              `Masukkan nomor di atas, pastikan nominalnya ${formatRupiah(total)}, lalu bayar.`,
            ]}
          />
        </>
      )
    case "ewallet":
      return (
        <>
          <p
            data-placeholder="ewallet-redirect"
            className="mt-4 rounded-xl border-2 border-dashed border-line-strong p-4 text-center text-sm font-semibold text-ink-muted"
          >
            [Tombol buka aplikasi {instructions.walletName} dari {site.paymentPartner}]
          </p>
          <Steps
            items={[
              `Buka aplikasi ${instructions.walletName} di HP Anda.`,
              `Setujui permintaan pembayaran ${formatRupiah(total)} dari ${site.name}.`,
              "Kembali ke halaman ini. Status diperbarui otomatis.",
            ]}
          />
        </>
      )
  }
}
