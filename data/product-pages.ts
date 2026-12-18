import type { FaqItem } from "./faq"
import type { ServiceSlug } from "./products"
import { site } from "./site"

// Content of /produk/[slug]. The pages stay noindex until prices come from the real supplier (docs/backlog.md item 5);
// review this copy again then, because some answers describe the mock flow (e.g. months, late fees).

export type ProductPage = {
  /** <title>, before the " | Toopay" suffix. */
  title: string
  description: string
  heading: string
  intro: string
  steps: string[]
  faq: FaqItem[]
}

const PAY = "Pilih metode bayar (QRIS, virtual account, atau e-wallet) dan selesaikan pembayaran."

export const productPages: Record<ServiceSlug, ProductPage> = {
  pulsa: {
    title: "Beli Pulsa & Paket Data Semua Operator",
    description:
      "Isi pulsa dan paket data Telkomsel, Indosat, XL, Axis, Tri, Smartfren, dan by.U tanpa daftar akun. Operator terdeteksi otomatis dan total tampil sebelum bayar.",
    heading: "Pulsa & Paket Data",
    intro: "Masukkan nomor HP, operatornya terdeteksi dari 4 digit pertama. Pilih nominal pulsa atau paket data, lalu bayar tanpa perlu daftar akun.",
    steps: ["Masukkan nomor HP tujuan.", "Pilih nominal pulsa atau paket data.", PAY, "Pulsa atau kuota masuk ke nomor tujuan. Nomor SN tampil di struk."],
    faq: [
      {
        id: "salah-operator",
        question: "Bagaimana kalau nomornya bukan operator yang saya pilih?",
        answer: [
          "Operator dibaca dari 4 digit pertama nomor HP, lalu server memeriksanya lagi sebelum pesanan dibuat. Nomor yang bukan milik operator produk ditolak sebelum Anda membayar.",
        ],
      },
      {
        id: "masa-aktif",
        question: "Apa arti masa aktif paket data?",
        answer: ["Masa aktif adalah lama kuota bisa dipakai sejak paket masuk. Kuota yang tersisa setelah masa aktif habis mengikuti aturan operator masing-masing."],
      },
      {
        id: "belum-masuk",
        question: "Pulsa belum masuk, apa yang harus saya lakukan?",
        answer: [
          "Buka halaman status lewat Cek Status Transaksi. Kalau pesanan masih diproses lebih dari 5 menit setelah dibayar, halaman itu menampilkan penjelasan dan tombol untuk menghubungi CS.",
        ],
      },
    ],
  },
  pln: {
    title: "Token Listrik & Tagihan PLN Pascabayar",
    description: "Beli token listrik PLN dan bayar tagihan PLN pascabayar tanpa daftar akun. Nama pelanggan, daya, rincian tagihan, dan total tampil sebelum bayar.",
    heading: "Token Listrik & Tagihan PLN",
    intro: "Untuk meteran prabayar, beli token. Untuk listrik pascabayar, bayar tagihan bulanan beserta tunggakan dan dendanya. Nama pelanggan selalu tampil sebelum Anda membayar.",
    steps: ["Masukkan nomor meter atau ID pelanggan, lalu tekan Cek.", "Periksa nama pelanggan, lalu pilih nominal token atau lihat rincian tagihan.", PAY, "Token 20 angka atau bukti bayar tagihan tampil di struk."],
    faq: [
      {
        id: "nomor-meter",
        question: "Di mana letak nomor meter listrik prabayar?",
        answer: [
          "Nomor meter terdiri dari 11 digit dan tertulis di bagian depan meteran listrik. Anda juga bisa memakai ID pelanggan 12 digit yang tercetak di struk pembelian token sebelumnya.",
        ],
      },
      {
        id: "id-pascabayar",
        question: "Di mana ID pelanggan PLN pascabayar?",
        answer: ["ID pelanggan 12 digit tertulis di lembar tagihan listrik atau di struk pembayaran bulan sebelumnya."],
      },
      {
        id: "denda",
        question: "Kenapa tagihan saya ada dendanya?",
        answer: [
          "Tagihan yang lewat jatuh tempo dikenai biaya keterlambatan. Kalau ada tunggakan beberapa bulan, rinciannya tampil per bulan beserta dendanya sebelum Anda membayar, dan semuanya dibayar sekaligus.",
        ],
      },
      {
        id: "masukkan-token",
        question: "Bagaimana cara memasukkan token?",
        answer: ["Token 20 angka tampil di halaman struk setelah transaksi berhasil. Ketik angka itu di tombol meteran, lalu tekan Enter."],
      },
    ],
  },
  bpjs: {
    title: "Bayar Iuran BPJS Kesehatan",
    description: "Bayar iuran BPJS Kesehatan untuk 1 sampai 12 bulan tanpa daftar akun. Nama peserta, jumlah anggota keluarga, dan total tampil sebelum bayar.",
    heading: "Iuran BPJS Kesehatan",
    intro: "Bayar iuran untuk seluruh anggota keluarga dalam satu nomor VA, untuk bulan ini atau sekaligus beberapa bulan ke depan.",
    steps: ["Masukkan nomor VA BPJS lalu tekan Cek.", "Pilih jumlah bulan, lalu periksa nama peserta dan jumlah anggota.", PAY, "Bukti bayar tampil di struk."],
    faq: [
      {
        id: "nomor-va",
        question: "Di mana nomor VA BPJS Kesehatan?",
        answer: [
          "Nomor virtual account keluarga terdiri dari 16 digit dan bisa dilihat di aplikasi Mobile JKN. Nomor ini juga bisa disusun dari 88888 diikuti 11 digit terakhir nomor kartu peserta.",
        ],
      },
      {
        id: "beberapa-bulan",
        question: "Bisa bayar untuk beberapa bulan sekaligus?",
        answer: ["Bisa, 1 sampai 12 bulan. Totalnya dihitung untuk semua anggota keluarga dalam nomor VA itu dan tampil sebelum Anda membayar."],
      },
      {
        id: "sudah-dibayar",
        question: "Bagaimana kalau iuran bulan ini sudah dibayar?",
        answer: ["Hasil cek akan menyebutkan bahwa tagihan bulan ini sudah dibayar, dan tidak ada yang perlu dibayar lagi."],
      },
    ],
  },
  pdam: {
    title: "Bayar Tagihan Air PDAM",
    description: "Bayar tagihan air PDAM tanpa daftar akun. Pilih wilayah, masukkan nomor pelanggan, lalu periksa nama, pemakaian, denda, dan total sebelum bayar.",
    heading: "Tagihan Air PDAM",
    intro: "Pilih wilayah PDAM Anda, masukkan nomor pelanggan, lalu periksa rincian tagihan per bulan sebelum membayar.",
    steps: ["Pilih wilayah PDAM.", "Masukkan nomor pelanggan lalu tekan Cek.", "Periksa nama pelanggan dan rincian tagihan.", PAY],
    faq: [
      {
        id: "nomor-pelanggan",
        question: "Di mana nomor pelanggan PDAM?",
        answer: ["Nomor pelanggan tertulis di rekening air atau struk pembayaran bulan sebelumnya. Panjangnya berbeda di setiap daerah."],
      },
      {
        id: "wilayah",
        question: "Wilayah saya tidak ada di daftar. Bagaimana?",
        answer: ["Daftar wilayah mengikuti PDAM yang bisa dibayar lewat penyedia kami. Kalau wilayah Anda belum ada, tagihannya belum bisa dibayar di sini."],
      },
      {
        id: "denda",
        question: "Kenapa ada denda di tagihan saya?",
        answer: ["PDAM mengenakan denda untuk tagihan yang lewat jatuh tempo. Besarnya ditentukan masing-masing PDAM dan tampil per bulan sebelum Anda membayar."],
      },
    ],
  },
  internet: {
    title: "Bayar Tagihan Internet & TV Kabel",
    description: "Bayar tagihan internet rumah dan TV kabel tanpa daftar akun. Pilih provider, masukkan nomor pelanggan, lalu periksa nama dan total sebelum bayar.",
    heading: "Tagihan Internet & TV Kabel",
    intro: "Pilih provider, masukkan nomor pelanggan, lalu periksa nama dan rincian tagihan sebelum membayar.",
    steps: ["Pilih provider internet atau TV kabel.", "Masukkan nomor pelanggan lalu tekan Cek.", "Periksa nama pelanggan dan rincian tagihan.", PAY],
    faq: [
      {
        id: "nomor-pelanggan",
        question: "Di mana nomor pelanggan internet saya?",
        answer: ["Nomor pelanggan tertulis di tagihan bulanan, email tagihan, atau aplikasi resmi provider Anda."],
      },
      {
        id: "provider",
        question: "Provider saya tidak ada di daftar. Bagaimana?",
        answer: ["Daftar provider mengikuti yang bisa dibayar lewat penyedia kami. Kalau provider Anda belum ada, tagihannya belum bisa dibayar di sini."],
      },
      {
        id: "belum-tersedia",
        question: "Muncul pesan tagihan belum tersedia. Artinya?",
        answer: ["Provider belum menerbitkan tagihan bulan ini. Coba cek lagi beberapa hari kemudian."],
      },
    ],
  },
  "e-wallet": {
    title: "Isi Saldo GoPay, OVO, DANA, ShopeePay & LinkAja",
    description: "Isi saldo e-wallet GoPay, OVO, DANA, ShopeePay, dan LinkAja tanpa daftar akun. Nama pemilik akun tampil sebelum bayar.",
    heading: "Isi Saldo E-Wallet",
    intro: "Pilih e-wallet, masukkan nomor HP yang terdaftar, dan pastikan nama pemilik akunnya benar sebelum membayar.",
    steps: ["Pilih e-wallet.", "Masukkan nomor HP yang terdaftar. Nama pemilik akun tampil otomatis.", "Pilih nominal saldo.", PAY],
    faq: [
      {
        id: "nama-akun",
        question: "Kenapa nama pemilik akun ditampilkan?",
        answer: ["Supaya Anda yakin saldo masuk ke akun yang benar. Kalau nama yang tampil bukan yang Anda maksud, periksa lagi nomornya sebelum membayar."],
      },
      {
        id: "belum-terdaftar",
        question: "Muncul pesan nomor belum terdaftar. Bagaimana?",
        answer: ["Saldo hanya bisa diisi ke nomor yang sudah terdaftar di e-wallet tersebut. Daftar dulu di aplikasinya, lalu ulangi."],
      },
      {
        id: "biaya-admin",
        question: "Berapa biaya adminnya?",
        answer: ["Biaya admin tertulis di setiap nominal dan sudah dijumlahkan ke total sebelum Anda membayar."],
      },
    ],
  },
  game: {
    title: "Top Up Voucher Game",
    description: "Top up diamond dan voucher game tanpa daftar akun. Nickname akun tampil sebelum bayar, jadi top up tidak salah alamat.",
    heading: "Top Up Voucher Game",
    intro: "Pilih game, masukkan ID akun Anda, lalu pastikan nickname yang tampil benar sebelum memilih nominal.",
    steps: ["Pilih game.", "Masukkan User ID (dan Zone ID atau server kalau diminta), lalu tekan Cek akun.", "Periksa nickname, lalu pilih nominal.", PAY],
    faq: [
      {
        id: "user-id",
        question: "Di mana User ID dan Zone ID?",
        answer: ["Biasanya di halaman profil di dalam game. Di Mobile Legends, Zone ID adalah angka di dalam tanda kurung setelah User ID."],
      },
      {
        id: "nickname",
        question: "Kenapa nickname ditampilkan sebelum bayar?",
        answer: ["Supaya Anda yakin top up masuk ke akun yang benar. Top up yang sudah masuk ke akun lain tidak bisa ditarik kembali."],
      },
      {
        id: "belum-masuk",
        question: "Top up belum masuk ke akun. Bagaimana?",
        answer: [`Cek statusnya lewat Cek Status Transaksi. Kalau sudah berhasil tetapi belum masuk, hubungi CS ${site.name} dengan nomor pesanan Anda.`],
      },
    ],
  },
}
