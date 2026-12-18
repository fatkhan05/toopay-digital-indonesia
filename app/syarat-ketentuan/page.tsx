import type { Metadata } from "next"
import Link from "next/link"
import { LegalPage, type LegalSection } from "@/components/legal/legal-page"
import { SiteContact } from "@/components/legal/site-contact"
import { getService } from "@/data/products"
import { visiblePromos } from "@/data/promos"
import { site } from "@/data/site"
import { noIndex } from "@/lib/routes"

export const metadata: Metadata = {
  title: "Syarat & Ketentuan",
  // Template: stays out of search results until the text is complete and reviewed.
  robots: noIndex,
}

const sections: LegalSection[] = [
  {
    id: "umum",
    title: "Ketentuan umum",
    body: (
      <>
        <p>
          Layanan {site.name} dioperasikan oleh {site.legalName}. Dengan membuat pesanan, Anda menyetujui syarat dan ketentuan ini.
        </p>
        <p>[ISI: data legalitas yang benar-benar dimiliki, misalnya NIB. Hapus kalimat ini jika belum ada.]</p>
      </>
    ),
  },
  {
    id: "layanan",
    title: "Layanan yang tersedia",
    body: (
      <>
        <p>
          {site.name} menjual produk digital dan menerima pembayaran tagihan: pulsa, paket data, token listrik PLN, tagihan PLN, BPJS Kesehatan, PDAM, internet,
          {getService("game") ? " saldo e-wallet, dan voucher game." : " dan saldo e-wallet."}
        </p>
        <p>[ISI: peran {site.name} dalam transaksi, misalnya penjual kembali produk dari mitra penyedia, dan nama mitra penyedia jika boleh disebut.]</p>
      </>
    ),
  },
  {
    id: "pemesanan",
    title: "Pemesanan dan pembayaran",
    body: (
      <ul>
        <li>Pembelian tidak memerlukan akun. Anda cukup mengisi nomor tujuan dan memilih metode pembayaran.</li>
        <li>Total yang harus dibayar, termasuk biaya admin, tampil sebelum Anda menekan tombol bayar. Jika harga dari penyedia berubah, kami menampilkan total baru dan meminta persetujuan Anda sebelum melanjutkan.</li>
        <li>Pembayaran diproses oleh {site.paymentPartner}. Pesanan yang tidak dibayar sampai batas waktu yang tampil di halaman pembayaran dibatalkan otomatis.</li>
        <li>[ISI: biaya tambahan per metode pembayaran, jika ada.]</li>
      </ul>
    ),
  },
  {
    id: "nomor-tujuan",
    title: "Kebenaran nomor tujuan",
    body: (
      <>
        <p>
          Anda bertanggung jawab atas nomor HP, nomor meter, atau ID pelanggan yang Anda isi. Untuk token PLN dan tagihan, nama pelanggan tampil sebelum pembayaran
          supaya bisa Anda periksa.
        </p>
        <p>[ISI: ketentuan jika pembeli salah mengisi nomor dan transaksi sudah berhasil terkirim ke nomor tersebut.]</p>
      </>
    ),
  },
  {
    id: "gagal-refund",
    title: "Transaksi gagal dan pengembalian dana",
    body: (
      <p>
        Jika pembayaran sudah diterima tetapi transaksi gagal di penyedia, dana dikembalikan sesuai{" "}
        <Link href="/kebijakan-refund" className="font-semibold text-brand underline underline-offset-2">
          Kebijakan Refund
        </Link>
        .
      </p>
    ),
  },
  {
    id: "promo",
    title: "Promo",
    body: (
      <>
        <p>[ISI: ketentuan umum promo, misalnya satu kode untuk satu transaksi, batas kuota, dan hak membatalkan promo yang disalahgunakan.]</p>
        {visiblePromos.map((promo) => (
          <p key={promo.id}>
            Promo {promo.headline.toLowerCase()} {promo.amount} {promo.condition}, kode {promo.code}, berlaku sampai {promo.validUntil}. [ISI: produk yang termasuk dan
            yang dikecualikan.]
          </p>
        ))}
      </>
    ),
  },
  {
    id: "tanggung-jawab",
    title: "Batas tanggung jawab",
    body: <p>[ISI: batas tanggung jawab {site.name}, misalnya atas gangguan dari operator, biller, atau mitra pembayaran. Wajib ditinjau ahli hukum.]</p>,
  },
  {
    id: "perubahan",
    title: "Perubahan ketentuan",
    body: <p>[ISI: cara {site.name} memberi tahu perubahan syarat dan ketentuan, dan kapan perubahan mulai berlaku.]</p>,
  },
  {
    id: "hukum",
    title: "Hukum yang berlaku dan penyelesaian sengketa",
    body: <p>[ISI: hukum yang berlaku dan cara penyelesaian sengketa. Wajib ditinjau ahli hukum.]</p>,
  },
  {
    id: "kontak",
    title: "Kontak",
    body: <SiteContact />,
  },
]

export default function Page() {
  return (
    <LegalPage
      title="Syarat & Ketentuan"
      intro={<p>Ketentuan ini mengatur pembelian produk digital dan pembayaran tagihan di {site.name}. Mohon dibaca sebelum membayar.</p>}
      sections={sections}
    />
  )
}
