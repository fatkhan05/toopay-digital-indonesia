import { site } from "@/data/site"

export type FaqItem = {
  id: string
  question: string
  /** Plain paragraphs. Links are rendered by the Faq component from `link`. */
  answer: string[]
  link?: { href: string; label: string }
}

export const faq: FaqItem[] = [
  {
    id: "aman",
    question: "Apakah aman?",
    answer: [
      `Pembayaran diproses oleh ${site.paymentPartner}, mitra pembayaran berizin Bank Indonesia. Toopay tidak pernah meminta PIN, OTP, atau password m-banking Anda.`,
      "Sebelum membayar, Anda melihat nama pelanggan dan total biaya lebih dulu, jadi Anda bisa memastikan tujuannya benar.",
    ],
  },
  {
    id: "saldo-terpotong",
    question: "Saldo terpotong tapi transaksi gagal?",
    answer: [
      `Jika pembayaran sudah kami terima tetapi produk gagal terkirim, dana dikembalikan otomatis dalam ${site.refundDays} hari kerja ke metode pembayaran yang Anda pakai.`,
      "Anda bisa memantau statusnya di halaman Cek Status Transaksi dengan nomor pesanan dari struk.",
    ],
    link: { href: "/kebijakan-refund", label: "Baca Kebijakan Refund" },
  },
  {
    id: "lama-proses",
    question: "Berapa lama prosesnya?",
    answer: [
      "Pesanan diproses begitu pembayaran terkonfirmasi. Statusnya tampil langsung di halaman transaksi, jadi Anda tidak perlu menebak.",
      `Jika status belum berhasil setelah ${site.csResponseMinutes} menit, hubungi CS dengan menyertakan nomor pesanan.`,
    ],
  },
  {
    id: "biaya-admin",
    question: "Apakah ada biaya admin?",
    answer: [
      "Ada untuk sebagian produk, misalnya token PLN dan tagihan. Biaya admin selalu tampil terpisah di kartu nominal dan di ringkasan pesanan sebelum Anda membayar.",
      "Angka total yang Anda lihat adalah jumlah yang Anda bayar. Tidak ada biaya tambahan setelah itu.",
    ],
  },
  {
    id: "hubungi-cs",
    question: "Bagaimana cara menghubungi CS?",
    answer: [
      `Lewat WhatsApp (tombol hijau di pojok kanan bawah) atau email ${site.email}. CS melayani pada ${site.operatingHours}.`,
      "Sertakan nomor pesanan supaya CS bisa langsung memeriksa transaksi Anda.",
    ],
  },
]
