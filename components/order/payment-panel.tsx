"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronDownIcon } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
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

          <Instructions instructions={payment.instructions} total={order.quote.total} isMock={isMock} />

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
        <PriceBreakdown quote={order.quote} priceLabel={order.kind === "bill" ? "Tagihan" : "Harga"} methodName={payment.methodName} promoCode={order.promoCode} className="mt-5" />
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

function QrPlaceholder({ label }: { label: string }) {
  return (
    <div
      data-placeholder="qris"
      className="mx-auto mt-5 flex aspect-square w-full max-w-[220px] items-center justify-center rounded-2xl border-2 border-dashed border-line-strong bg-white p-4 text-center text-sm font-semibold text-ink-muted"
    >
      {label}
    </div>
  )
}

/** One payment channel, folded so the buyer opens only the one they use. Native <details>: no JavaScript. */
function Channel({ title, steps, open = false }: { title: string; steps: string[]; open?: boolean }) {
  return (
    <details name="kanal-bayar" open={open} className="group border-line not-last:border-b">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-lg py-3 text-[15px] font-bold text-ink hover:text-brand focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-brand/45 [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDownIcon aria-hidden="true" className="size-5 shrink-0 text-ink-muted transition-transform group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="pb-4">
        <Steps items={steps} />
      </div>
    </details>
  )
}

// [KONFIRMASI] Generic steps. Replace with the per-bank steps [PAYMENT_PARTNER] publishes once the contract is signed:
// menu names differ between banks and change over time.
function vaChannels(bankName: string, total: number) {
  const amount = formatRupiah(total)
  return [
    {
      title: `m-Banking ${bankName}`,
      steps: [`Buka aplikasi m-banking ${bankName} lalu masuk.`, "Pilih menu pembayaran atau transfer ke Virtual Account.", `Masukkan nomor Virtual Account di atas, periksa nama merchant dan nominal ${amount}, lalu bayar.`],
    },
    {
      title: `ATM ${bankName}`,
      steps: ["Masukkan kartu dan PIN.", "Pilih menu Transfer atau Pembayaran, lalu Virtual Account.", `Masukkan nomor Virtual Account, pastikan nominalnya ${amount}, lalu konfirmasi.`],
    },
    {
      title: "Dari bank lain",
      steps: [
        "Buka m-banking bank Anda dan pilih transfer antarbank.",
        `Pilih bank tujuan ${bankName}, lalu masukkan nomor Virtual Account sebagai nomor rekening.`,
        `Transfer tepat ${amount}. Bank Anda mungkin mengenakan biaya transfer sendiri.`,
      ],
    },
  ]
}

function Instructions({ instructions, total, isMock }: { instructions: PaymentInstructions; total: number; isMock: boolean }) {
  switch (instructions.kind) {
    case "qris":
      return (
        <>
          <QrPlaceholder label={`[Kode QRIS dari ${site.paymentPartner}]`} />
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
          <p className="mt-5 text-sm font-semibold text-ink-muted">Cara bayar</p>
          <div className="mt-1">
            {vaChannels(instructions.bankName, total).map((channel, index) => (
              <Channel key={channel.title} title={channel.title} steps={channel.steps} open={index === 0} />
            ))}
          </div>
        </>
      )
    case "ewallet":
      return (
        <>
          {/* Phones: open the wallet app directly. Desktop: no app here, so the QR comes first. */}
          <div className="mt-5 md:hidden">
            <a href={instructions.appUrl} className={`${buttonVariants({ size: "lg" })} h-13 w-full text-[17px]`}>
              Buka aplikasi {instructions.walletName}
            </a>
            {isMock && <p className="mt-2 text-center text-[13px] text-ink-muted">Mode uji: tombol ini tidak membuka aplikasi.</p>}
            <details className="group mt-4 rounded-xl border border-line px-4">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
                Bayar dari HP lain? Pindai kode QR
                <ChevronDownIcon aria-hidden="true" className="size-5 shrink-0 text-ink-muted transition-transform group-open:rotate-180 motion-reduce:transition-none" />
              </summary>
              <div className="pb-4">
                <QrPlaceholder label={`[Kode QR ${instructions.walletName} dari ${site.paymentPartner}]`} />
              </div>
            </details>
          </div>
          <div className="hidden md:block">
            <QrPlaceholder label={`[Kode QR ${instructions.walletName} dari ${site.paymentPartner}]`} />
            <p className="mt-3 text-center text-sm text-ink-muted">Pindai dengan aplikasi {instructions.walletName} di HP Anda.</p>
          </div>
          <Steps
            items={[
              `Buka aplikasi ${instructions.walletName} lewat tombol di atas, atau pindai kode QR-nya.`,
              `Setujui permintaan pembayaran ${formatRupiah(total)} dari ${site.name}.`,
              "Kembali ke halaman ini. Status diperbarui otomatis.",
            ]}
          />
        </>
      )
  }
}
