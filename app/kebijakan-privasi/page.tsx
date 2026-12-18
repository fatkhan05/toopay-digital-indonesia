import type { Metadata } from "next"
import { LegalPage, type LegalSection } from "@/components/legal/legal-page"
import { SiteContact } from "@/components/legal/site-contact"
import { site } from "@/data/site"
import { noIndex } from "@/lib/routes"

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  // Template: stays out of search results until the text is complete and reviewed.
  robots: noIndex,
}

// The data list mirrors what the code collects today. Update it whenever a form field or integration changes.
const sections: LegalSection[] = [
  {
    id: "data",
    title: "Data yang kami terima",
    body: (
      <ul>
        <li>Nomor tujuan transaksi: nomor HP, nomor meter, ID pelanggan, nomor VA BPJS, nomor akun e-wallet, atau ID akun game.</li>
        <li>Nama pelanggan, nama pemilik akun, atau nickname, beserta detail tagihan yang dikirim oleh biller saat nomor dicek.</li>
        <li>Nomor WhatsApp dan email yang Anda isi saat checkout, jika Anda mengisinya. Keduanya dipakai untuk mengirim struk. Nomor WhatsApp juga bisa dipakai untuk cek status.</li>
        <li>Kode promo yang Anda pakai, jika ada.</li>
        <li>Metode pembayaran yang Anda pilih. Data kartu, rekening, PIN, dan OTP diproses oleh {site.paymentPartner}, bukan oleh {site.name}.</li>
        <li>Alamat IP, dipakai untuk membatasi percobaan cek status, cek akun, dan kode promo yang berulang.</li>
        <li>[ISI: data lain jika nanti ditambahkan, misalnya akun pengguna atau alat analitik.]</li>
      </ul>
    ),
  },
  {
    id: "tujuan",
    title: "Untuk apa data dipakai",
    body: (
      <ul>
        <li>Memproses pesanan dan mengirimkannya ke penyedia produk.</li>
        <li>Menampilkan status transaksi dan struk, dan mengirim struk ke WhatsApp atau email yang Anda isi.</li>
        <li>Menangani pertanyaan dan keluhan melalui CS.</li>
        <li>Mencegah penyalahgunaan layanan.</li>
        <li>[ISI: tujuan lain, jika ada.]</li>
      </ul>
    ),
  },
  {
    id: "pihak-ketiga",
    title: "Pihak yang menerima data",
    body: (
      <>
        <p>Data pesanan dikirim ke pihak yang diperlukan untuk menyelesaikan transaksi:</p>
        <ul>
          <li>Mitra penyedia produk: [ISI: nama mitra].</li>
          <li>Mitra pembayaran: {site.paymentPartner}.</li>
        </ul>
        <p>[ISI: pernyataan apakah data dijual atau dibagikan untuk iklan. Tulis hanya yang benar.]</p>
      </>
    ),
  },
  {
    id: "penyimpanan",
    title: "Penyimpanan dan masa simpan",
    body: <p>[ISI: lokasi penyimpanan data, berapa lama data pesanan disimpan, dan kapan dihapus.]</p>,
  },
  {
    id: "keamanan",
    title: "Keamanan",
    body: (
      <>
        <p>
          Halaman struk hanya bisa dibuka dengan nomor pesanan lengkap. Hasil cek status dengan nomor HP menyamarkan nomor tujuan dan tidak menampilkan token atau nomor SN.
        </p>
        <p>[ISI: langkah keamanan lain yang benar-benar diterapkan. Jangan menulis sertifikasi yang belum dimiliki.]</p>
      </>
    ),
  },
  {
    id: "hak",
    title: "Hak Anda",
    body: <p>[ISI: hak pemilik data dan cara mengajukannya, sesuai peraturan pelindungan data pribadi yang berlaku. Wajib ditinjau ahli hukum.]</p>,
  },
  {
    id: "cookie",
    title: "Cookie dan analitik",
    body: <p>[ISI: daftar cookie dan alat analitik yang dipakai. Jika belum ada, tulis bahwa situs belum memakai cookie pelacak.]</p>,
  },
  {
    id: "kontak",
    title: "Kontak",
    body: (
      <>
        <p>Pertanyaan tentang data pribadi bisa dikirim ke:</p>
        <SiteContact />
      </>
    ),
  },
]

export default function Page() {
  return (
    <LegalPage
      title="Kebijakan Privasi"
      intro={<p>Halaman ini menjelaskan data apa yang {site.name} terima saat Anda bertransaksi, untuk apa, dan siapa saja yang menerimanya.</p>}
      sections={sections}
    />
  )
}
