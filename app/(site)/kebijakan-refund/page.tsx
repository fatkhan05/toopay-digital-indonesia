import type { Metadata } from "next"
import Link from "next/link"
import { LegalPage, type LegalSection } from "@/components/legal/legal-page"
import { SiteContact } from "@/components/legal/site-contact"
import { site } from "@/data/site"
import { noIndex } from "@/lib/routes"

export const metadata: Metadata = {
  title: "Kebijakan Refund",
  // Template: stays out of search results until the text is complete and reviewed.
  robots: noIndex,
}

// Mirrors the order states in lib/orders/status.ts: REFUND_DIPROSES, GAGAL and KADALUARSA.
const sections: LegalSection[] = [
  {
    id: "otomatis",
    title: "Kapan dana dikembalikan otomatis",
    body: (
      <>
        <p>
          Jika pembayaran Anda sudah kami terima tetapi transaksi gagal di penyedia, status pesanan berubah menjadi <strong>Refund diproses</strong>. Dana dikembalikan ke
          metode pembayaran yang Anda pakai dalam {site.refundDays} hari kerja. Anda tidak perlu mengajukan.
        </p>
        <p>[ISI: apakah biaya admin ikut dikembalikan.]</p>
      </>
    ),
  },
  {
    id: "tanpa-potongan",
    title: "Pembayaran gagal atau kedaluwarsa",
    body: (
      <p>
        Jika status pesanan <strong>Pembayaran gagal</strong> atau <strong>Kedaluwarsa</strong>, pesanan tidak diproses dan tidak ada tagihan yang perlu dibayar. Jika saldo
        atau rekening Anda ternyata terpotong, hubungi CS dengan menyertakan nomor pesanan.
      </p>
    ),
  },
  {
    id: "berhasil",
    title: "Transaksi yang sudah berhasil",
    body: <p>[ISI: ketentuan untuk transaksi berstatus Berhasil, misalnya apakah bisa dibatalkan, termasuk jika pembeli salah mengisi nomor tujuan.]</p>,
  },
  {
    id: "cek",
    title: "Cara memantau refund",
    body: (
      <p>
        Buka{" "}
        <Link href="/cek-status" className="font-semibold text-brand underline underline-offset-2">
          Cek Status Transaksi
        </Link>{" "}
        dan masukkan nomor pesanan, atau nomor HP beserta 4 karakter terakhir nomor pesanan. [ISI: apakah pembeli mendapat pemberitahuan saat dana sudah dikembalikan.]
      </p>
    ),
  },
  {
    id: "kontak",
    title: "Kontak",
    body: (
      <>
        <p>Jika dana belum kembali setelah {site.refundDays} hari kerja, hubungi CS pada {site.operatingHours}:</p>
        <SiteContact />
      </>
    ),
  },
]

export default function Page() {
  return (
    <LegalPage
      title="Kebijakan Refund"
      intro={<p>Halaman ini menjelaskan kapan dana Anda dikembalikan dan bagaimana memantaunya.</p>}
      sections={sections}
    />
  )
}
