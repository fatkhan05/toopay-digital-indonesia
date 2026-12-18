import Link from "next/link"
import { LandmarkIcon, MessageCircleIcon, RotateCcwIcon, UserCheckIcon } from "lucide-react"
import { getWhatsAppUrl, site } from "@/data/site"

export function TrustSection() {
  const whatsappUrl = getWhatsAppUrl("Halo CS Toopay, saya mau bertanya.")

  return (
    <section aria-labelledby="aman-title" className="bg-canvas py-12 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 id="aman-title" className="max-w-2xl text-2xl leading-tight font-extrabold tracking-tight text-ink sm:text-3xl">
          Kenapa Aman Bertransaksi di Toopay
        </h2>
        <p className="mt-3 max-w-2xl text-[15px] text-ink-muted sm:text-base">Hal-hal yang bisa Anda periksa sendiri, sebelum dan sesudah membayar.</p>

        <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          {/* The lead point gets the most room: it is the one a visitor can see working in the widget above. */}
          <article className="flex flex-col rounded-card border border-line bg-white p-6 sm:p-8">
            <UserCheckIcon className="size-8 text-brand" aria-hidden="true" />
            <h3 className="mt-4 text-xl font-extrabold text-ink">Nama pelanggan tampil sebelum bayar</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">
              Setelah Anda mengisi nomor meter atau ID pelanggan, nama pemiliknya tampil lebih dulu. Kalau namanya tidak sesuai, berhenti di situ dan periksa nomornya.
            </p>
            {/* Fills the leftover height next to the taller list, so the card has no empty band. */}
            <figure className="mt-6 flex flex-col justify-center rounded-2xl bg-canvas p-4 sm:p-5 lg:flex-1">
              <figcaption className="text-[13px] font-semibold text-ink-muted">Contoh tampilan</figcaption>
              <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm lg:gap-y-2 lg:text-[15px]">
                <dt className="text-ink-muted">Nomor meter</dt>
                <dd className="font-semibold text-ink">1234 5678 9012</dd>
                <dt className="text-ink-muted">Nama</dt>
                <dd className="font-semibold text-ink">NAMA SESUAI DATA PLN</dd>
                <dt className="text-ink-muted">Tarif / Daya</dt>
                <dd className="font-semibold text-ink">R1 / 1.300 VA</dd>
              </dl>
            </figure>
          </article>

          <ul className="flex flex-col divide-y divide-line rounded-card border border-line bg-white px-6 sm:px-8">
            <li className="flex gap-4 py-6">
              <RotateCcwIcon className="mt-0.5 size-6 shrink-0 text-brand" aria-hidden="true" />
              <div>
                <h3 className="text-base font-bold text-ink">Refund otomatis jika transaksi gagal</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-ink-muted">
                  Dana kembali ke metode pembayaran Anda dalam {site.refundDays} hari kerja, tanpa perlu mengajukan.
                </p>
                <Link href="/kebijakan-refund" className="mt-1 inline-flex min-h-11 items-center text-[15px] font-semibold text-brand underline-offset-4 hover:underline">
                  Baca Kebijakan Refund
                </Link>
              </div>
            </li>
            <li className="flex gap-4 py-6">
              <LandmarkIcon className="mt-0.5 size-6 shrink-0 text-brand" aria-hidden="true" />
              <div>
                <h3 className="text-base font-bold text-ink">Pembayaran diproses oleh mitra resmi berizin Bank Indonesia</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-ink-muted">
                  Mitra pembayaran kami: {site.paymentPartner}. Toopay tidak pernah meminta PIN, OTP, atau password m-banking Anda.
                </p>
              </div>
            </li>
            <li className="flex gap-4 py-6">
              <MessageCircleIcon className="mt-0.5 size-6 shrink-0 text-brand" aria-hidden="true" />
              <div>
                <h3 className="text-base font-bold text-ink">CS via WhatsApp, rata-rata respons {site.csResponseMinutes} menit</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-ink-muted">Melayani pada {site.operatingHours}. Sertakan nomor pesanan supaya bisa langsung dicek.</p>
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-1 inline-flex min-h-11 items-center text-[15px] font-semibold text-brand underline-offset-4 hover:underline"
                  >
                    Chat CS sekarang
                  </a>
                )}
              </div>
            </li>
          </ul>
        </div>
      </div>
    </section>
  )
}
