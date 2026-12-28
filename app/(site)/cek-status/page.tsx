import type { Metadata } from "next"
import { StatusLookup } from "@/components/order/status-lookup"
import { getWhatsAppUrl, site } from "@/data/site"

export const metadata: Metadata = {
  title: "Cek Status Transaksi",
  description: "Cek status pembelian pulsa, token PLN, dan tagihan di Toopay pakai nomor pesanan, atau nomor HP plus 4 karakter terakhir nomor pesanan. Tanpa login.",
  alternates: { canonical: "/cek-status" },
}

export default function Page() {
  const whatsappUrl = getWhatsAppUrl(`Halo CS ${site.name}, saya mau menanyakan status pesanan.`)

  return (
    <div className="bg-canvas">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:px-8 lg:py-12">
        <div>
          <h1 className="text-2xl leading-tight font-extrabold tracking-tight text-ink sm:text-3xl">Cek Status Transaksi</h1>
          <p className="mt-2 mb-6 max-w-2xl text-[15px] text-ink-muted sm:text-base">Tanpa login. Hasilnya menampilkan status dan nomor tujuan yang disamarkan.</p>
          <StatusLookup />
        </div>

        <aside className="flex flex-col gap-4 lg:pt-[4.5rem]">
          <section aria-labelledby="cari-nomor-title" className="rounded-card border border-line bg-white p-5">
            <h2 id="cari-nomor-title" className="text-base font-bold text-ink">
              Di mana nomor pesanan saya?
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">
              Nomor pesanan tampil di halaman pembayaran dan di struk, lengkap dengan tombol salin. Formatnya 36 karakter, contoh: 3f2b1c4d-0a1b-4c2d-8e3f-1a2b3c4d5e6f.
            </p>
          </section>
          <section aria-labelledby="bantuan-title" className="rounded-card border border-line bg-white p-5">
            <h2 id="bantuan-title" className="text-base font-bold text-ink">
              Masih ada kendala?
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">
              CS melayani pada {site.operatingHours}. Sertakan nomor pesanan supaya bisa langsung dicek.
            </p>
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex min-h-11 items-center text-[15px] font-semibold text-brand underline-offset-4 hover:underline"
              >
                Chat CS lewat WhatsApp
              </a>
            )}
          </section>
        </aside>
      </div>
    </div>
  )
}
