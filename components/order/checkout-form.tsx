"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import type { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PAYMENT_GROUPS, paymentMethods } from "@/data/payment-methods"
import { formatRupiah } from "@/lib/format"
import type { PriceChange } from "@/lib/orders/pricing"
import type { OrderView } from "@/lib/orders/types"
import { checkoutFormSchema } from "@/lib/validations"
import { OrderDetails } from "./order-details"
import { PriceBreakdown } from "./price-breakdown"

type FormInput = z.input<typeof checkoutFormSchema>
type FormOutput = z.output<typeof checkoutFormSchema>

type ConfirmResponse = { order?: OrderView; error?: string; code?: string; priceChange?: PriceChange }

export function CheckoutForm({ order, isMock }: { order: OrderView; isMock: boolean }) {
  const router = useRouter()
  const [quote, setQuote] = useState(order.quote)
  const [priceChange, setPriceChange] = useState<PriceChange | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)
  const [leaving, setLeaving] = useState(false)
  // One key per visit: a retried or double-submitted request is recognised by the server as the same payment.
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null)
  const askContactPhone = order.kind === "pln" || order.kind === "bill"

  const form = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: { paymentMethod: undefined, contactPhone: "" },
  })
  const { errors, isSubmitting } = form.formState

  async function onSubmit(values: FormOutput) {
    const key = idempotencyKey ?? crypto.randomUUID()
    if (!idempotencyKey) setIdempotencyKey(key)
    setServerError(null)
    try {
      const response = await fetch(`/api/orders/${order.id}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, shownTotal: quote.total, idempotencyKey: key }),
      })
      const data = (await response.json().catch(() => ({}))) as ConfirmResponse

      if (response.ok || data.code === "already_confirmed" || data.code === "expired") {
        setLeaving(true)
        const status = data.order?.status
        router.replace(status === "MENUNGGU_PEMBAYARAN" ? `/checkout/${order.id}/bayar` : `/transaksi/${order.id}`)
        return
      }
      if (data.code === "price_changed" && data.order && data.priceChange) {
        setQuote(data.order.quote)
        setPriceChange(data.priceChange)
        return
      }
      setServerError(data.error ?? "Pembayaran belum bisa dibuat. Coba lagi sebentar lagi.")
    } catch {
      setServerError("Koneksi terputus. Periksa internet Anda lalu coba lagi.")
    }
  }

  const busy = isSubmitting || leaving

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-6">
      <div className="flex flex-col gap-4">
        <section aria-labelledby="pesanan-title" className="rounded-card border border-line bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 id="pesanan-title" className="text-sm font-semibold text-ink-muted">
              Pesanan Anda
            </h2>
            <Link href="/#beli" className="inline-flex min-h-11 items-center text-sm font-semibold text-brand underline-offset-4 hover:underline">
              Ubah pesanan
            </Link>
          </div>
          <OrderDetails order={order} className="mt-1" />
          {order.customerName && (
            <p className="mt-4 rounded-xl bg-brand-soft px-4 py-3 text-sm leading-relaxed text-ink">Pastikan nama pelanggan di atas sesuai sebelum membayar.</p>
          )}
        </section>

        <fieldset className="rounded-card border border-line bg-white p-5 sm:p-6" aria-describedby={errors.paymentMethod ? "metode-error" : undefined}>
          <legend className="sr-only">Metode pembayaran</legend>
          <p aria-hidden="true" className="text-base font-bold text-ink">
            Metode pembayaran
          </p>
          <div className="mt-4 flex flex-col gap-5">
            {PAYMENT_GROUPS.map((group) => (
              <div key={group.kind} role="group" aria-labelledby={`metode-${group.kind}`}>
                <p id={`metode-${group.kind}`} className="mb-2 text-sm font-semibold text-ink-muted">
                  {group.label}
                </p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {paymentMethods
                    .filter((method) => method.kind === group.kind)
                    .map((method) => (
                      <label
                        key={method.id}
                        data-placeholder="payment-logo"
                        className="flex h-12 items-center justify-center rounded-xl border border-line bg-white px-3 text-[15px] font-bold text-ink transition-colors hover:border-brand/60 has-checked:border-brand has-checked:bg-brand-soft has-checked:text-brand has-focus-visible:outline-solid has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand/45"
                      >
                        <input type="radio" value={method.id} className="sr-only" {...form.register("paymentMethod")} />
                        {method.name}
                      </label>
                    ))}
                </div>
              </div>
            ))}
          </div>
          {errors.paymentMethod && (
            <p id="metode-error" role="alert" className="mt-3 text-sm font-medium text-danger">
              {errors.paymentMethod.message}
            </p>
          )}
        </fieldset>

        {askContactPhone && (
          <div className="rounded-card border border-line bg-white p-5 sm:p-6">
            <Label htmlFor="contact-phone" className="text-base font-bold text-ink">
              Nomor HP <span className="font-normal text-ink-muted">(opsional)</span>
            </Label>
            <p id="contact-phone-hint" className="mt-1 text-sm text-ink-muted">
              Supaya pesanan ini bisa dicek dengan nomor HP, tanpa nomor pesanan.
            </p>
            <Input
              id="contact-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="Contoh: 0812 3456 7890"
              className="mt-3"
              aria-invalid={errors.contactPhone ? true : undefined}
              aria-describedby={errors.contactPhone ? "contact-phone-error" : "contact-phone-hint"}
              {...form.register("contactPhone")}
            />
            {errors.contactPhone && (
              <p id="contact-phone-error" role="alert" className="mt-2 text-sm font-medium text-danger">
                {errors.contactPhone.message}
              </p>
            )}
          </div>
        )}
      </div>

      <section aria-labelledby="rincian-title" className="rounded-card border border-line bg-white p-5 [--struk-bg:var(--canvas)] [--struk-inset:1.25rem] sm:p-6 sm:[--struk-inset:1.5rem] lg:sticky lg:top-24">
        <h2 id="rincian-title" className="text-base font-bold text-ink">
          Rincian pembayaran
        </h2>
        <PriceBreakdown quote={quote} className="mt-4" />

        {priceChange && (
          <div role="alert" className="mt-4 rounded-xl bg-pending-soft px-4 py-3 text-sm leading-relaxed text-ink">
            <p className="font-bold">Harga berubah sejak ditampilkan</p>
            <p className="mt-1">
              Sebelumnya {formatRupiah(priceChange.previousTotal)}, sekarang {formatRupiah(priceChange.currentTotal)} dari penyedia. Tekan tombol bayar lagi
              kalau setuju dengan total baru.
            </p>
          </div>
        )}
        {serverError && (
          <p role="alert" className="mt-4 rounded-xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
            {serverError}
          </p>
        )}

        <Button type="submit" size="lg" className="mt-5 h-13 w-full text-[17px]" disabled={busy}>
          {busy ? "Membuat pembayaran..." : `Bayar ${formatRupiah(quote.total)}`}
        </Button>
        <p className="mt-3 text-center text-[13px] leading-snug text-ink-muted">
          Dengan membayar, Anda menyetujui{" "}
          <Link href="/syarat-ketentuan" className="font-semibold text-brand underline underline-offset-2">
            Syarat & Ketentuan
          </Link>
          .
        </p>
        {isMock && (
          <p className="mt-3 rounded-lg bg-pending-soft px-3 py-2 text-[13px] leading-snug font-medium text-pending">Mode uji: tidak ada uang yang ditagih.</p>
        )}
      </section>
    </form>
  )
}
