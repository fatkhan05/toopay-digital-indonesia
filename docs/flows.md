# Peta alur transaksi

Status: **selesai di Phase 2.6**, semua masih memakai `MockProvider`, `MockPaymentGateway`, dan `MockNotifier`. Kolom "Status" menunjukkan keadaan sekarang; kolom "Sebelum 2.6" mencatat titik awalnya. Kolom "E2E" menyebut spec yang menguji alurnya.

## Alur umum

Semua produk memakai alur dan state machine yang sama (`lib/orders/status.ts`). Yang berbeda per produk hanya formulir dan pengecekan sebelum bayar.

```mermaid
flowchart LR
  A[Formulir produk<br/>widget beranda atau /produk/slug] -->|sku + nomor| B[POST /api/orders<br/>harga dihitung server]
  B --> C[/checkout/id<br/>DRAFT/]
  C -->|metode bayar, promo, kontak| D[POST confirm<br/>harga + biaya + diskon dihitung ulang]
  D --> E[/checkout/id/bayar<br/>MENUNGGU_PEMBAYARAN/]
  E -->|webhook / simulator dev| F[/transaksi/id<br/>DIPROSES/]
  F --> G[BERHASIL<br/>struk + token/SN]
  F --> H[REFUND_DIPROSES]
  E --> I[GAGAL]
  C --> J[KADALUARSA]
  E --> J
```

```mermaid
stateDiagram-v2
  [*] --> DRAFT
  DRAFT --> MENUNGGU_PEMBAYARAN: confirm
  DRAFT --> KADALUARSA: 30 menit
  MENUNGGU_PEMBAYARAN --> DIPROSES: dibayar
  MENUNGGU_PEMBAYARAN --> GAGAL: pembayaran gagal
  MENUNGGU_PEMBAYARAN --> KADALUARSA: 15 menit
  DIPROSES --> BERHASIL: supplier sukses
  DIPROSES --> REFUND_DIPROSES: supplier menolak
```

Tidak ada transisi baru di Phase 2.6. "Diproses terlalu lama" adalah tampilan untuk order `DIPROSES` yang sudah lewat 5 menit sejak dibayar, bukan status baru. "Buat pesanan baru" dan "Beli lagi" membuat order baru, tidak menghidupkan order lama.

## Alur per produk

| Produk | Langkah | Input & validasi (client + server) | Cek sebelum bayar | Layar error | Status | Sebelum 2.6 | E2E |
|---|---|---|---|---|---|---|---|
| **Pulsa** | nomor HP → nominal → Beli | HP 10–13 digit, awalan 08/+62, operator dikenali; server cek operator = operator SKU | – | awalan tidak dikenal, nomor beda operator, produk tidak tersedia | ✅ | ✅ | `order-flow` |
| **Paket Data** | nomor HP → paket (kuota, masa aktif, harga) → Beli | sama dengan pulsa | – | sama | ✅ | 🟡 paket sama untuk semua operator | `products` |
| **PLN token** | nomor meter → Cek → nama & daya → nominal → Beli | 11–12 digit | nama pelanggan, tarif/daya | tidak ditemukan, gangguan | ✅ | ✅ | `products`, `order-flow` |
| **PLN pascabayar** | ID pelanggan → Cek → rincian → Bayar | 12 digit | nama, periode per bulan, jumlah bulan, denda, admin per bulan, total | tidak ditemukan, gangguan, sudah lunas, belum terbit | ✅ | 🟡 1 periode, tanpa denda | `products`, `scenarios` |
| **BPJS Kesehatan** | nomor VA → jumlah bulan (1–12) → Cek → rincian → Bayar | VA 16 digit; bulan 1–12 | nama peserta, kelas, jumlah anggota, iuran per bulan, total | tidak ditemukan, gangguan, sudah lunas | ✅ | 🟡 tanpa pilihan bulan | `products` |
| **PDAM** | wilayah PDAM → nomor pelanggan → Cek → rincian → Bayar | wilayah dari daftar; nomor 6–20 digit | nama, wilayah, pemakaian m³, periode, denda, total | wilayah belum dipilih, tidak ditemukan, gangguan, sudah lunas, belum terbit | ✅ | ❌ | `products`, `scenarios` |
| **Internet & TV kabel** | provider → nomor pelanggan → Cek → rincian → Bayar | provider dari daftar; nomor 8–16 digit | nama, provider, paket, periode, total | tidak ditemukan, gangguan, sudah lunas, belum terbit | ✅ | ❌ | `products` |
| **E-Wallet** | e-wallet → nomor HP → nama akun (otomatis) → nominal → Beli | HP valid; server cek ulang nama akun saat order dibuat dan saat konfirmasi | nama akun tujuan | akun tidak terdaftar, gangguan | ✅ | 🟡 tanpa nama akun | `products` |
| **Voucher Game** (`gameEnabled`) | game → User ID (+ Zone/Server) → Cek akun → nickname → nominal → Beli | aturan panjang User ID per game; Zone ID angka atau Server dari daftar | nickname | ID tidak ditemukan, gangguan | ✅ (development saja; 404 di production) | ❌ | `products` |

Daftar wilayah PDAM, provider internet, dan game adalah data mock di `lib/ppob/catalog.ts`. Di Phase 3 daftar ini diambil dari supplier.

### Semua formulir tersedia di dua tempat

| Produk | Widget beranda | `/produk/[slug]` |
|---|---|---|
| Pulsa, Data | tab Pulsa, Data | `/produk/pulsa`: tab Pulsa, Data |
| PLN token, pascabayar | tab PLN, tab Tagihan | `/produk/pln`: tab Token, Tagihan |
| BPJS, PDAM, Internet | tab Tagihan (pilih jenis) | `/produk/bpjs`, `/produk/pdam`, `/produk/internet` (jenis sudah terkunci) |
| E-Wallet | tab E-Wallet | `/produk/e-wallet` |
| Voucher Game | tab Game (hanya saat game tampil) | `/produk/game` |

## Checkout & pembayaran

| Bagian | Isi | Status | Sebelum 2.6 |
|---|---|---|---|
| Ringkasan pesanan | produk, nama, rincian per bulan untuk tagihan, semua dari server | ✅ | ✅ |
| Metode bayar | QRIS, VA BCA/BRI/Mandiri/BNI, GoPay/OVO/DANA; biaya per metode tampil di pilihan dan dihitung server | ✅ | 🟡 tanpa biaya |
| Gerai retail | tidak ada di `data/payment-methods.ts`, jadi tidak dibuat | – | – |
| Kode promo | kolom opsional, dicek di server: masa berlaku, minimal transaksi, produk, kuota, satu kode per transaksi, rate limit; diskon dihitung ulang saat konfirmasi | ✅ (production: tersembunyi selama `promosEnabled: false`) | ❌ |
| Kirim struk | nomor WhatsApp dan/atau email, opsional | ✅ | ❌ |
| Halaman bayar QRIS | kode QR (placeholder di mode uji), langkah | ✅ | ✅ |
| Halaman bayar VA | nomor VA, langkah per kanal (m-Banking, ATM, dari bank lain) | ✅ (langkah bertanda `[KONFIRMASI]`) | 🟡 |
| Halaman bayar e-wallet | HP: tombol "Buka aplikasi" + QR cadangan; desktop: QR | ✅ | 🟡 |

Rumus total: `harga + denda + admin − diskon + biaya metode`. Diskon hanya memotong harga produk. Biaya metode persen dihitung dari `harga + denda + admin − diskon`, dibulatkan ke atas ke rupiah.

## Setelah bayar

| Keadaan | Yang tampil | Status | Sebelum 2.6 |
|---|---|---|---|
| `DIPROSES` < 5 menit | penjelasan, polling otomatis | ✅ | ✅ |
| `DIPROSES` ≥ 5 menit | penjelasan, estimasi `[x]` jam, tombol hubungi CS | ✅ | ❌ |
| `BERHASIL` | struk, token/SN, cetak, **Beli lagi** (isi ulang formulir yang sama), **Laporkan masalah** (WhatsApp, nomor pesanan saja) | ✅ | 🟡 |
| `REFUND_DIPROSES` | tiga langkah refund, estimasi `[x]` hari kerja, hubungi CS, link kebijakan refund | ✅ | 🟡 |
| `KADALUARSA` / `GAGAL` | **Buat pesanan baru** dengan isi yang sama (order baru, harga baru) | ✅ | 🟡 |
| Notifikasi | `Notifier` (mock mencatat pesan) saat `BERHASIL` dan `REFUND_DIPROSES`; tanpa token; `/dev/outbox` di development | ✅ | ❌ |

Tanpa `NEXT_PUBLIC_WHATSAPP_NUMBER`, tombol hubungi CS diganti teks berisi email CS dan nomor pesanan.

"Beli lagi" menyimpan produk dan nomor di `sessionStorage` lalu membuka `/produk/[slug]`, sehingga nomor tidak pernah masuk URL. "Buat pesanan baru" memanggil `POST /api/orders/[id]/reorder`, yang membuat order baru dari SKU dan nomor order lama lalu menghitung harganya lagi.

## Nomor uji mock

| Berakhiran | Hasil |
|---|---|
| `0000` | tidak ditemukan (meter, tagihan, akun e-wallet, User ID game) |
| `9999` | biller/penyedia gangguan |
| `1111` | dibayar, lalu supplier menolak: `REFUND_DIPROSES` |
| `2222` | tagihan sudah lunas |
| `3333` | tagihan belum terbit |
| `4444` | tunggakan 3 bulan (PLN pascabayar dan PDAM dengan denda, internet tanpa denda) |
| `5555` | supplier tidak kunjung selesai: `DIPROSES` lama |

Kode promo uji (hanya saat `PAYMENT_GATEWAY=mock`): `UJI10RB` (10%, maks Rp 10.000, min Rp 50.000), `UJIPLN` (Rp 2.000, hanya PLN), `UJILAMA` (sudah berakhir), `UJIHABIS` (kuota habis).

## `/produk/[slug]`

- Formulir produk, daftar harga dan biaya admin dari mock dengan label "Harga contoh", langkah transaksi, FAQ khusus produk (`data/product-pages.ts`), title dan meta description sendiri.
- Tetap noindex dan di luar sitemap sampai harga asli tersedia (backlog 5).
- Slug yang tidak ada: `proxy.ts` menjawab 404 sebelum streaming dimulai. Cara ini yang disarankan dokumentasi Next 16 untuk Cache Components: `notFound()` di dalam halaman baru berjalan setelah shell terkirim dengan status 200.
