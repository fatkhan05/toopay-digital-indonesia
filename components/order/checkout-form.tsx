"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import type { z } from "zod/mini"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PAYMENT_GROUPS, feeLabel, getPaymentMethod, paymentMethods } from "@/data/payment-methods"
import { formatRupiah } from "@/lib/format"
import { buildQuote, withAdjustments, type PriceChange, type Quote } from "@/lib/orders/pricing"
import type { OrderView } from "@/lib/orders/types"
import { checkoutForm } from "@/lib/forms"
import { BuyAgainLink } from "./buy-again-link"
import { OrderDetails } from "./order-details"
import { PriceBreakdown } from "./price-breakdown"
import { PromoField } from "./promo-field"
import { ClientForm } from "@/components/shared/client-form"

type FormInput = z.input<typeof checkoutForm>
type FormOutput = z.output<typeof checkoutForm>

type ConfirmResponse = { order?: OrderView; error?: string; code?: string; priceChange?: PriceChange }

/** The server's quote for the item (with any discount) plus the fee of the method the buyer is looking at. */
function previewQuote(quote: Quote, methodId: string | undefined): Quote {
  const base = buildQuote({ price: quote.price, penalty: quote.penalty, adminFee: quote.adminFee })
  return withAdjustments(base, { discount: quote.discount, fee: methodId ? getPaymentMethod(methodId)?.fee : undefined })
}

type Props = { order: OrderView; isMock: boolean; promoEnabled: boolean }

export function CheckoutForm({ order, isMock, promoEnabled }: Props) {
  const router = useRouter()
  const [quote, setQuote] = useState(order.quote)
  const [promoCode, setPromoCode] = useState(order.promoCode)
  const [priceChange, setPriceChange] = useState<PriceChange | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)
  const [leaving, setLeaving] = useState(false)
  // One key per visit: a retried or double-submitted request is recognised by the server as the same payment.
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null)

  const form = useForm<FormInput, unknown, FormOutput>({
    resolver: zodResolver(checkoutForm),
    defaultValues: { paymentMethod: undefined, contactPhone: "", contactEmail: "" },
  })
  const { errors, isSubmitting } = form.formState
  const methodId = useWatch({ control: form.control, name: "paymentMethod" })
  const method = methodId ? getPaymentMethod(methodId) : undefined
  const shown = previewQuote(quote, methodId)

  function takeOrder(next: OrderView) {
    setQuote(next.quote)
    setPromoCode(next.promoCode)
    setPriceChange(null)
  }

  async function onSubmit(values: FormOutput) {
    const key = idempotencyKey ?? crypto.randomUUID()
    if (!idempotencyKey) setIdempotencyKey(key)
    setServerError(null)
    try {
      const response = await fetch(`/api/orders/${order.id}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, shownTotal: previewQuote(quote, values.paymentMethod).total, idempotencyKey: key }),
      })
      const data = (await response.json().catch(() => ({}))) as ConfirmResponse

      if (response.ok || data.code === "already_confirmed" || data.code === "expired") {
        setLeaving(true)
        const status = data.order?.status
        router.replace(status === "MENUNGGU_PEMBAYARAN" ? `/checkout/${order.id}/bayar` : `/transaksi/${order.id}`)
        return
      }
      if (data.code === "price_changed" && data.order && data.priceChange) {
        takeOrder(data.order)
        setPriceChange(data.priceChange)
        return
      }
      // A promo that stopped applying was removed by the server; show the new total with the reason.
      if (data.code?.startsWith("promo_") && data.order) takeOrder(data.order)
      setServerError(data.error ?? "Pembayaran belum bisa dibuat. Coba lagi sebentar lagi.")
    } catch {
      setServerError("Koneksi terputus. Periksa internet Anda lalu coba lagi.")
    }
  }

  const busy = isSubmitting || leaving

  return (
    <ClientForm onSubmit={form.handleSubmit(onSubmit)} noValidate className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-6">
      <div className="flex flex-col gap-4">
        <section aria-labelledby="pesanan-title" className="rounded-card border border-line bg-white p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 id="pesanan-title" className="text-sm font-semibold text-ink-muted">
              Pesanan Anda
            </h2>
            <BuyAgainLink order={order} className="inline-flex min-h-11 items-center text-sm font-semibold text-brand underline-offset-4 hover:underline">
              Ubah pesanan
            </BuyAgainLink>
          </div>
          <OrderDetails order={order} className="mt-1" />
          {order.customerName && (
            <p className="mt-4 rounded-xl bg-brand-soft px-4 py-3 text-sm leading-relaxed text-ink">
              Pastikan {order.kind === "game" ? "nickname" : order.kind === "ewallet" ? "nama akun" : "nama pelanggan"} di atas sesuai sebelum membayar.
            </p>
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
                    .filter((item) => item.kind === group.kind)
                    .map((item) => (
                      <label
                        key={item.id}
                        data-placeholder="payment-logo"
                        className="flex min-h-14 flex-col items-center justify-center rounded-xl border border-line bg-white px-3 py-2 text-[15px] font-bold text-ink transition-colors hover:border-brand/60 has-checked:border-brand has-checked:bg-brand-soft has-checked:text-brand has-focus-visible:outline-solid has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand/45"
                      >
                        {/* The name is the method; the fee is read as its description, not as part of the name. */}
                        <input type="radio" value={item.id} aria-label={item.name} aria-describedby={`fee-${item.id}`} className="sr-only" {...form.register("paymentMethod")} />
                        {item.name}
                        <span id={`fee-${item.id}`} className="text-xs font-semibold text-ink-muted">
                          {feeLabel(item.fee)}
                        </span>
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
          {isMock && <p className="mt-4 text-[13px] text-ink-muted">Biaya metode bayar di atas contoh, menunggu kontrak payment gateway.</p>}
        </fieldset>

        <div className="rounded-card border border-line bg-white p-5 sm:p-6">
          <p className="text-base font-bold text-ink">
            Kirim struk <span className="font-normal text-ink-muted">(opsional)</span>
          </p>
          <p className="mt-1 text-sm text-ink-muted">Struk dikirim setelah transaksi selesai. Token dan nomor SN tetap hanya tampil di halaman struk.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <label htmlFor="contact-phone" className="text-sm font-semibold text-ink">
                Nomor WhatsApp
              </label>
              <Input
                id="contact-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="Contoh: 0812 3456 7890"
                aria-invalid={errors.contactPhone ? true : undefined}
                aria-describedby={errors.contactPhone ? "contact-phone-error" : "contact-phone-hint"}
                {...form.register("contactPhone")}
              />
              {errors.contactPhone ? (
                <p id="contact-phone-error" role="alert" className="text-sm font-medium text-danger">
                  {errors.contactPhone.message}
                </p>
              ) : (
                <p id="contact-phone-hint" className="text-[13px] text-ink-muted">
                  Pesanan juga bisa dicek dengan nomor ini.
                </p>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="contact-email" className="text-sm font-semibold text-ink">
                Email
              </label>
              <Input
                id="contact-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="nama@email.com"
                aria-invalid={errors.contactEmail ? true : undefined}
                aria-describedby={errors.contactEmail ? "contact-email-error" : undefined}
                {...form.register("contactEmail")}
              />
              {errors.contactEmail && (
                <p id="contact-email-error" role="alert" className="text-sm font-medium text-danger">
                  {errors.contactEmail.message}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      <section
        aria-labelledby="rincian-title"
        className="rounded-card border border-line bg-white p-5 [--struk-bg:var(--canvas)] [--struk-inset:1.25rem] sm:p-6 sm:[--struk-inset:1.5rem] lg:sticky lg:top-24"
      >
        <h2 id="rincian-title" className="text-base font-bold text-ink">
          Rincian pembayaran
        </h2>
        <PriceBreakdown quote={shown} priceLabel={order.kind === "bill" ? "Tagihan" : "Harga"} methodName={method?.name} promoCode={promoCode} className="mt-4" />

        {promoEnabled && (
          <div className="mt-5 border-t border-line pt-5">
            <PromoField
              orderId={order.id}
              appliedCode={promoCode}
              disabled={busy}
              onChange={(next) => {
                takeOrder(next)
                setServerError(null)
              }}
            />
          </div>
        )}

        {priceChange && (
          <div role="alert" className="mt-4 rounded-xl bg-pending-soft px-4 py-3 text-sm leading-relaxed text-ink">
            <p className="font-bold">Harga berubah sejak ditampilkan</p>
            <p className="mt-1">
              Sebelumnya {formatRupiah(priceChange.previousTotal)}, sekarang {formatRupiah(priceChange.currentTotal)}. Tekan tombol bayar lagi kalau setuju dengan total
              baru.
            </p>
          </div>
        )}
        {serverError && (
          <p role="alert" className="mt-4 rounded-xl bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
            {serverError}
          </p>
        )}

        <Button type="submit" size="lg" className="mt-5 h-13 w-full text-[17px]" disabled={busy}>
          {busy ? "Membuat pembayaran..." : `Bayar ${formatRupiah(shown.total)}`}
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
    </ClientForm>
  )
}
