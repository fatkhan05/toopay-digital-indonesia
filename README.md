# Toopay

Website PPOB (pulsa, paket data, token & tagihan PLN, BPJS, PDAM, internet, e-wallet, voucher game). Pembeli tidak perlu akun: guest checkout adalah alur utama.

Stack: Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS 4, shadcn/ui, zod + react-hook-form, Vitest, Playwright.

Form di browser memakai `zod/mini` (`lib/forms.ts`) supaya bundle tetap kecil. Validasi lengkap tetap di server (`lib/validations.ts`), dan `lib/forms.test.ts` memastikan keduanya memberi hasil dan pesan yang sama.

## Menjalankan

```bash
npm install
cp .env.example .env.local   # isi seperlunya, default sudah jalan dengan data uji
npm run dev                  # http://localhost:3000
```

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server development |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm test` | Unit test (Vitest): state machine, harga, validasi, rate limit, operator, order service |
| `npm run test:e2e` | E2E (Playwright) di Chrome terpasang, ukuran layar 390px dan 1280px. Butuh `npm run dev`: dipakai ulang kalau sudah jalan |
| `npm run build` | Build produksi |
| `npm run check:placeholders` | Memindai HTML build produksi untuk placeholder (`[ISI ...]`, `[NAMA PT]`, `data-placeholder`, dan sejenisnya). Jalankan setelah `npm run build`. Default hanya laporan; `-- --strict` gagal kalau ada temuan (untuk CI/launch) |
| `npm run df:check` | Memeriksa API Digiflazz asli dengan key development: saldo, price list, inquiry nomor uji, satu topup `testing: true`. Menolak jalan di test, CI, dan production. Beri jeda 5 menit antar-jalan (batas price list) |

## Variabel lingkungan

Lihat `.env.example`. Semua kunci API hanya dibaca di server, jangan diberi awalan `NEXT_PUBLIC_`.

| Variabel | Isi |
|---|---|
| `PPOB_PROVIDER` | `mock` (default). Supplier PPOB yang dipakai |
| `PPOB_USERNAME`, `PPOB_API_KEY` | Kredensial supplier asli |
| `DIGIFLAZZ_USERNAME`, `DIGIFLAZZ_DEV_KEY`, `DIGIFLAZZ_PROD_KEY`, `DIGIFLAZZ_WEBHOOK_SECRET` | Kredensial Digiflazz, hanya di `.env.local`. IP mesin pemanggil harus di-whitelist di Digiflazz |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Login admin lewat Clerk. Tanpa keduanya `/admin` tertutup |
| `ADMIN_EMAILS` | Email yang boleh membuka `/admin`, dipisah koma. Kosong berarti tidak ada yang bisa masuk |
| `PAYMENT_GATEWAY` | `mock` (default). Payment gateway yang dipakai |
| `PAYMENT_GATEWAY_KEY` | Kunci payment gateway asli, juga untuk verifikasi webhook |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Nomor WhatsApp CS, format `6281234567890`. Tombol WhatsApp tersembunyi sampai diisi |
| `NEXT_PUBLIC_SITE_URL` | URL publik situs, untuk canonical, Open Graph, dan sitemap |
| `NOTIFIER` | `mock` (default). Pengirim struk lewat email/WhatsApp. Mock hanya mencatat pesan, lihat `/dev/outbox` |
| `DEPLOY_ENV` | Isi `production` **hanya** di server production yang tidak memakai Vercel. Di Vercel, `VERCEL_ENV` dari platform yang dipakai. Tanpa keduanya, situs dianggap preview dan tidak boleh diindeks (lihat bawah) |

### Preview tidak diindeks

Selama build bukan production (`VERCEL_ENV` atau `DEPLOY_ENV` bukan `production`), `robots.txt` berisi `Disallow: /`, setiap respons membawa header `X-Robots-Tag: noindex, nofollow`, dan halaman tanpa aturan robots sendiri mendapat meta `noindex`. Nilainya dibaca saat build (`lib/deployment.ts`), jadi build ulang setelah mengubahnya.

Build di CI atau hosting (`CI` atau `VERCEL` terisi) yang menghasilkan preview mencetak satu baris di log build:

```
PREVIEW MODE: noindex aktif (DEPLOY_ENV=(kosong)). Kalau ini production, ...
```

Kalau baris ini muncul di log deploy production, variabel lingkungannya belum diisi dan situs tidak akan muncul di Google. Build lokal tidak mencetaknya.

Akibatnya build lokal (`npm run build && npm run start`) juga noindex. Skor SEO Lighthouse lokal dan di preview turun karena itu; itu disengaja.

## Halaman admin

`/admin` berisi pesanan yang perlu ditangani, daftar dan pencarian pesanan, detail pesanan, dan pencatatan refund.

1. Buat aplikasi di https://dashboard.clerk.com, lalu salin kedua kunci dari menu **API keys** ke `.env.local`.
2. Isi `ADMIN_EMAILS` dengan email yang boleh masuk.
3. Di Clerk, ubah **Access mode** menjadi **Invite-only** dan undang admin dari sana, atau buat akunnya di **Users**. Tanpa ini orang lain tetap bisa membuat akun, walaupun akun itu ditolak di `/admin`.
4. Untuk production, buat *production instance* di Clerk dan pakai kuncinya (`pk_live_`, `sk_live_`) di server production.

Yang boleh masuk hanya email utama yang terverifikasi dan ada di `ADMIN_EMAILS` (`lib/admin/access.ts`). Pemeriksaannya ada di setiap fungsi `lib/admin/data.ts`, bukan hanya di `proxy.ts`.

"Catat refund terkirim" hanya mencatat nomor referensi, waktu, dan email admin. Uangnya dikirim sendiri lewat bank atau payment gateway.

## Mengganti supplier dan payment gateway

- **Supplier PPOB:** implementasikan `PpobProvider` (`lib/ppob/types.ts`) di file baru, misalnya `lib/ppob/digiflazz-provider.ts`, lalu tambahkan `case` di `lib/ppob/provider.ts`. UI dan API hanya bicara dengan interface ini.
- **Payment gateway:** implementasikan `PaymentGateway` (`lib/payments/types.ts`), tambahkan `case` di `lib/payments/gateway.ts`, lalu lengkapi verifikasi tanda tangan di `app/api/webhooks/payment/route.ts`. Saat ini webhook menolak semua permintaan (401) karena verifikasinya belum ada.
- Callback supplier: `app/api/webhooks/provider/route.ts` (stub, juga menolak semua permintaan). Sampai diisi, status supplier dicek ulang setiap kali order dibaca.

Selama memakai `mock`, UI menampilkan label "Harga contoh" dan "Mode uji".

## Alur transaksi

```
DRAFT ──> MENUNGGU_PEMBAYARAN ──> DIPROSES ──> BERHASIL
  │              │    │               └──────> REFUND_DIPROSES
  │              │    └──> GAGAL (pembayaran gagal, tidak ada dana terpotong)
  └──────────────┴──────> KADALUARSA (tidak dibayar sampai batas waktu)
```

State machine ada di `lib/orders/status.ts`. Transisi di luar diagram ditolak dan diuji di `lib/orders/status.test.ts`. Order yang sudah dibayar tidak bisa langsung jadi GAGAL: kegagalan di supplier selalu lewat REFUND_DIPROSES.

1. **Widget** mengirim `POST /api/orders` berisi `sku` dan nomor tujuan saja. Server mencari harga di supplier, mengecek ulang nomor meter/ID pelanggan, lalu membuat order DRAFT dengan ID UUID (36 karakter, tidak bisa ditebak). Browser pindah ke `/checkout/<orderId>`, jadi nomor HP atau ID pelanggan tidak pernah masuk URL. Kalau total dari server berbeda dengan yang tadi tampil, widget memberi tahu dulu.
2. **Checkout** (`/checkout/<orderId>`): pilih metode bayar. `POST /api/orders/<id>/confirm` menghitung ulang harga. Kalau berubah, server menolak dengan `price_changed` dan halaman menampilkan total baru untuk disetujui.
3. **Pembayaran** (`/checkout/<orderId>/bayar`): instruksi bayar dan hitung mundur 15 menit. Halaman hanya membaca status (`GET /api/orders/<id>`). Status pembayaran hanya berubah dari server: webhook payment gateway, atau simulator di development.
4. **Status & struk** (`/transaksi/<orderId>`): tahapan transaksi, lalu struk dengan token/SN. Token dan SN hanya tampil di halaman ini.

Batas waktu: DRAFT 30 menit, pembayaran 15 menit (`lib/orders/service.ts`).

Alur per produk (input, validasi, cek nomor, layar error) ada di `docs/flows.md`. Setiap produk bisa dibeli dari widget beranda dan dari `/produk/<slug>`; keduanya memakai panel yang sama.

**Biaya metode bayar** (`data/payment-methods.ts`, masih contoh): QRIS Rp 0, virtual account Rp 2.000, e-wallet 1,5%. Biaya ini tampil di setiap pilihan metode dan dihitung ulang di server saat konfirmasi. Belum ada metode bayar di gerai retail.

**Kode promo** (`lib/orders/promo.ts`): kolom opsional di checkout, satu kode per pesanan. Server memeriksa masa berlaku, minimal transaksi, produk, dan kuota, lalu menghitung diskon dari harga produk (bukan dari admin atau biaya metode). Diskon dihitung ulang saat konfirmasi; kalau kode sudah tidak berlaku, kode dilepas dan pembeli diberi tahu sebelum membayar. Percobaan dibatasi 15 per 10 menit per IP dan 6 per 30 menit per pesanan.

**Setelah bayar:** pesanan yang DIPROSES lebih dari 5 menit menampilkan penjelasan, perkiraan waktu, dan kontak CS. Struk punya tombol "Beli lagi" (produk dan nomor disimpan di `sessionStorage` lalu formulir di `/produk/<slug>` terisi; tidak lewat URL) dan "Laporkan masalah" (pesan WhatsApp berisi nomor pesanan, tanpa token). Pesanan KADALUARSA atau GAGAL punya tombol "Buat pesanan baru" dengan isi yang sama (`POST /api/orders/<id>/reorder`, harga dihitung ulang).

**Struk lewat email/WhatsApp** (opsional di checkout): dikirim saat BERHASIL atau REFUND_DIPROSES lewat `Notifier` (`lib/notify/`). Pesannya berisi link ke halaman struk, tidak pernah token atau SN. Mock hanya mencatat pesan di memori; di development lihat `/dev/outbox` (halaman ini 404 di build produksi).

**Idempotensi:** tombol bayar dinonaktifkan selama permintaan berjalan, dan setiap kunjungan checkout mengirim satu `idempotencyKey`. Permintaan ulang dengan kunci yang sama mengembalikan pembayaran yang sama, dan permintaan bersamaan untuk satu order diantrekan. ID order juga dipakai sebagai `ref_id` ke supplier, jadi pengiriman ulang tidak membuat transaksi ganda.

**Cek status** (`/cek-status`): pakai nomor pesanan lengkap, atau nomor HP + 4 karakter terakhir nomor pesanan. Hasilnya menyamarkan nomor tujuan (`0812****5678`) dan tidak memuat token, SN, atau nomor pesanan lengkap. Pembatasan: 20 pencarian per 10 menit per alamat IP, dan 5 per 15 menit per nomor HP. Pembuatan order dibatasi 60 per 10 menit per IP.

## Mode uji (mock)

Nomor uji untuk supplier mock. Berlaku untuk nomor HP, nomor meter, ID pelanggan, nomor VA BPJS, nomor e-wallet, dan User ID game (dilihat dari 4 digit terakhir):

| Berakhiran | Hasil | Berlaku untuk |
|---|---|---|
| `0000` | Cek nomor: "tidak ditemukan" / akun belum terdaftar | Semua tagihan, token PLN, e-wallet, game |
| `9999` | Cek nomor: biller sedang gangguan, bisa dicoba lagi | Semua tagihan, token PLN, e-wallet, game |
| `2222` | "Tagihan bulan ini sudah dibayar" | PLN pascabayar, BPJS, PDAM, internet |
| `3333` | "Tagihan belum tersedia" | PLN pascabayar, PDAM, internet |
| `4444` | Tunggakan 3 bulan: rincian per bulan, denda per bulan untuk PLN dan PDAM | PLN pascabayar, PDAM, internet |
| `1111` | Pembayaran diterima, lalu supplier menolak: REFUND_DIPROSES | Semua produk |
| `5555` | Pembayaran diterima, supplier tidak pernah selesai: tetap DIPROSES (panel "masih diproses" muncul setelah 5 menit) | Semua produk |
| lainnya | Berhasil sekitar 3 detik setelah dibayar | Semua produk |

Nomor contoh yang lolos validasi: HP `081234567890`, meter PLN `12345678901`, ID pelanggan PLN `123456789012`, VA BPJS `8888801234567890`, PDAM `1234567`, internet `1234567890`, Mobile Legends `12345678` zona `1234`, Free Fire `123456789`, Genshin `812345678` server Asia. Ganti 4 digit terakhir untuk skenario di atas.

Kode promo uji (hanya saat `PAYMENT_GATEWAY=mock`, di development atau kalau `promosEnabled` aktif):

| Kode | Aturan | Untuk menguji |
|---|---|---|
| `UJI10RB` | Diskon 10%, maks Rp 10.000, minimal transaksi Rp 50.000, semua produk | Kode berlaku / minimal transaksi |
| `UJIPLN` | Potongan Rp 2.000, hanya PLN, minimal Rp 20.000 | Produk tidak termasuk (coba di pulsa) |
| `UJILAMA` | Sudah berakhir | Kode kedaluwarsa |
| `UJIHABIS` | Kuota 0 | Kuota habis |

**Simulator pembayaran:** di halaman pembayaran ada tombol "Simulasikan berhasil / gagal / kedaluwarsa". Tombol ini hanya ada saat `NODE_ENV=development` dan `PAYMENT_GATEWAY=mock`. Di build produksi komponennya tidak dirender dan endpoint `/api/dev/simulate-payment` menjawab 404.

## Komponen sementara (wajib diganti sebelum live)

Semua ditandai `TEMPORARY` di kode:

- **Penyimpanan order** (`lib/orders/store.ts`): di memori proses, disimpan di `globalThis` supaya tidak hilang saat hot reload. Hilang saat server restart dan tidak dibagi antar-instance. Ganti dengan database: kunci unik pada ID order dan penguncian baris.
- **Rate limit** (`lib/rate-limit.ts`): penghitung di memori. Ganti dengan penyimpanan bersama (misalnya Redis) kalau server lebih dari satu instance. Alamat IP diambil dari `x-forwarded-for`, yang hanya bisa dipercaya di belakang proxy yang menimpanya.
- **Supplier dan payment gateway mock** (`lib/ppob/mock-provider.ts`, `lib/payments/mock-gateway.ts`).
- **Kode promo**: aturan dan kolom checkout sudah ada, tetapi kode aslinya belum (`[KODE_PROMO]`). Kuota dihitung dari order di memori. `promosEnabled: false` di `data/site.ts` menyembunyikan banner, tombol salin kode, menu Promo, dan kolom kode promo di production. Di development semuanya tampil, termasuk kode uji di atas.
- **Notifier mock** (`lib/notify/mock-notifier.ts`): mencatat pesan di memori, tidak mengirim apa pun. Ganti dengan penyedia email/WhatsApp Business sebelum kolom "Kirim struk" diandalkan.
- **Daftar wilayah PDAM, provider internet, dan game** (`lib/ppob/catalog.ts`): daftar contoh. Ganti dengan daftar biller dari supplier.
- **Pengecekan status ke supplier** berjalan setiap kali order `DIPROSES` dibaca, belum dibatasi. Wajib dibatasi sebelum memakai supplier asli (`docs/backlog.md`).

## Placeholder yang perlu diisi

Konten dalam kurung siku adalah placeholder. `npm run check:placeholders` menampilkan semua yang masih terlihat di build produksi; bagian yang disembunyikan flag (promo, newsletter, testimoni) tidak dihitung karena tidak dirender.

| Placeholder | Lokasi |
|---|---|
| `PT [NAMA PERUSAHAAN]`, `[ALAMAT KANTOR LENGKAP ...]`, `[EMAIL CS]`, `[JAM OPERASIONAL CS]` | `data/site.ts` |
| `[x]` menit respons CS, `[x]` hari kerja refund, `[x]` jam batas pesanan diproses | `data/site.ts` |
| `[PAYMENT_PARTNER]` | `data/site.ts` |
| `[KODE_PROMO]`, `[tanggal]` | `data/promos.ts` |
| `[KONFIRMASI]` daftar metode pembayaran dan biayanya | `data/payment-methods.ts` |
| `[NOMOR WHATSAPP CS]` | isi `NEXT_PUBLIC_WHATSAPP_NUMBER` |
| `[ISI: ...]` | halaman legal dan Tentang Kami |
| `[LOGO]`, ikon layanan, logo operator/bank/e-wallet, kode QRIS | `public/icons/README.md` |
| Testimoni | `data/testimonials.ts`, hanya tampil di development sampai ada ulasan asli |
| Badge SSL / PCI DSS / PSE Komdigi | `data/site.ts`, set `enabled: true` hanya untuk yang benar-benar dimiliki |
| Daftar awalan nomor operator | `lib/operators.ts`, cek ulang sebelum launch |

## Halaman legal

`/syarat-ketentuan`, `/kebijakan-privasi`, `/kebijakan-refund`, dan `/tentang-kami` masih **template**. Setiap `[ISI: ...]` harus dilengkapi, lalu **seluruh isi wajib ditinjau ahli hukum sebelum launch**. Template ini sengaja tidak menyebut izin, pendaftaran, atau sertifikasi apa pun: tulis hanya yang benar-benar dimiliki, beserta tautan verifikasinya.

Selama masih template, halaman-halaman ini `noindex` dan tidak masuk sitemap. Setelah ditinjau: hapus `robots: noIndex` di halaman tersebut, lalu tambahkan path-nya ke `INDEXABLE_ROUTES` di `lib/routes.ts`.

## Deploy preview & ukur dengan PageSpeed Insights

Pengukuran Lighthouse di laptop pengembangan tidak stabil (skor 66–75 dan TBT 840–1.660 ms pada build yang sama, lihat `docs/backlog.md`). Angka yang dipakai untuk keputusan diambil dari PageSpeed Insights (PSI) pada deploy preview.

1. **Deploy preview.** Di Vercel: push branch, lalu buka URL preview dari dashboard atau komentar PR. Di host lain: deploy tanpa `DEPLOY_ENV`.
2. **Pastikan preview tidak diindeks.**
   ```bash
   curl -sI https://URL-PREVIEW/ | grep -i x-robots-tag   # harus: noindex, nofollow
   curl -s https://URL-PREVIEW/robots.txt                 # harus: Disallow: /
   ```
3. **Buka akses untuk PSI.** Kalau preview dilindungi login (Vercel Deployment Protection), PSI hanya melihat halaman login. Matikan perlindungan sementara untuk preview itu, atau pakai tautan bypass yang disediakan Vercel.
4. **Ukur.** Buka https://pagespeed.web.dev/, masukkan URL preview, pilih **Mobile**, jalankan **3 kali**. Catat median Performance, FCP, LCP, TBT, dan CLS dari bagian lab data (bukan data lapangan, yang belum ada untuk URL preview). Abaikan skor SEO: preview memang noindex.
5. **Putuskan.**
   - Median Performance **< 90** atau TBT **> 300 ms**: kerjakan kandidat optimasi di `docs/backlog.md` (item 4), lalu ukur ulang dengan cara yang sama.
   - Keduanya terpenuhi: catat angkanya di `docs/backlog.md` dan tutup item 4.

## Daftar periksa sebelum launch

- [ ] Supplier dan payment gateway asli terpasang, webhook memverifikasi tanda tangan
- [ ] Database menggantikan penyimpanan order dan rate limit di memori
- [ ] Semua placeholder terisi, aset dari `public/icons/README.md` tersedia, `npm run check:placeholders -- --strict` lulus
- [ ] Item `docs/backlog.md` selesai, terutama batas pengecekan status ke supplier
- [ ] Clerk production instance terpasang, Access mode **Invite-only**, `ADMIN_EMAILS` terisi
- [ ] Halaman legal ditinjau ahli hukum
- [ ] Indeks `/produk/*` setelah harga dari supplier asli. Halamannya sudah berfungsi (formulir, harga, FAQ, title, meta description) tetapi masih menampilkan harga contoh. Baca ulang FAQ-nya, hapus `robots: noIndex` di `app/(site)/produk/[slug]/page.tsx`, lalu tambahkan path-nya ke `INDEXABLE_ROUTES` di `lib/routes.ts` (otomatis masuk sitemap)
- [ ] Production terindeks: di Vercel otomatis (`VERCEL_ENV=production`); di host lain isi `DEPLOY_ENV=production`. Setelah go-live, cek `robots.txt` berisi `Allow: /` dan header `X-Robots-Tag` tidak ada
- [ ] Median PSI mobile ≥ 90 dan TBT ≤ 300 ms (lihat "Deploy preview & ukur dengan PageSpeed Insights")
- [ ] `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, dan `npm run build` lulus
