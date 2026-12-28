# Backlog Phase 3

Hal yang sudah diputuskan untuk Phase 3. Untuk syarat launch lainnya (supplier asli, database, legal), lihat "Daftar periksa sebelum launch" di README.

## 1. Batasi pengecekan status ke supplier

**Masalah.** Setiap kali order berstatus `DIPROSES` dibaca (`getOrder` di `lib/orders/service.ts`), server menanyakan status ke supplier lewat `reconcileSupplier`. Halaman pembayaran dan struk melakukan polling setiap 3 detik, jadi satu pembeli yang membiarkan halaman terbuka bisa mengirim 20 permintaan per menit ke supplier. Supplier asli punya rate limit.

**Yang harus dibuat.**
- Maksimal **1 pengecekan per order per 15 detik**. Simpan waktu pengecekan terakhir di order (misalnya `supplier.lastCheckedAt`). Pembacaan di antara itu mengembalikan status tersimpan tanpa memanggil supplier.
- Batas yang sama berlaku untuk pengiriman ulang ke supplier (`submitToSupplier`) setelah gagal.
- Callback dari supplier (`app/api/webhooks/provider`) tidak terkena batas ini: begitu tanda tangannya terverifikasi, status langsung diperbarui.
- Batas ini dicatat per order di penyimpanan bersama (database), bukan di memori proses, supaya tetap berlaku kalau server lebih dari satu instance.
- Unit test dengan jam palsu: dua pembacaan berjarak 5 detik memanggil supplier sekali, berjarak 16 detik memanggil dua kali.

## 2. Aktifkan promo

Kolom kode promo, aturan di server (masa berlaku, minimal transaksi, produk, kuota, satu kode per pesanan), diskon yang dihitung ulang saat konfirmasi, dan rate limit sudah ada sejak Phase 2.6 (`lib/orders/promo.ts`). Yang tersisa:
- Isi `[KODE_PROMO]` dan `[tanggal]` di `data/promos.ts` beserta `rule` sungguhan.
- Kuota dihitung dari order di memori. Setelah ada database, hitung dari tabel order dengan penguncian baris.
- Lengkapi bagian Promo di Syarat & Ketentuan, lalu set `promosEnabled: true`.

## 3. Cakupan cek placeholder untuk halaman struk

`npm run check:placeholders` membuat pesanan contoh lewat API untuk memindai halaman checkout dan pembayaran. Halaman `/transaksi/[orderId]` baru tampil setelah pembayaran, dan production sengaja tidak punya simulator, jadi halaman itu belum ikut dipindai. Setelah payment gateway sandbox terpasang, tambahkan pesanan berbayar dari sandbox ke skrip.

## 4. Ukur ulang performa beranda dengan PageSpeed Insights setelah deploy

Target: Lighthouse mobile Performance ≥ 90 dan TBT < 300 ms.

Pengukuran lokal belum bisa dipakai sebagai patokan. Di laptop pengembangan (build produksi, `next start`, 3 run, Desember 2026):

| Kondisi | Performance | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|
| Perintah standar (`--headless=new`) | 74 | 1,1 s | 3,0 s | 860 ms | 0 |
| Chrome `--disable-gpu` (Phase 2.5, sebelum menu desktop diganti) | 90 | 1,0 s | 2,1 s | 340 ms | 0 |

Di mode standar, Chrome baru menampilkan frame pertama sekitar 1 detik setelah halaman selesai dimuat. Sebagian besar TBT berasal dari tugas Chrome yang tidak terkait script situs ("Unattributable"): nilainya 74 sampai 1.300 ms pada build yang sama, sedangkan bagian dari script situs sekitar 400–600 ms. GPU tidak sedang dipakai program lain saat pengukuran, dan profil Chrome yang sudah "hangat" tidak mengubah hasil, jadi penyebab pastinya belum diketahui.

**Yang harus dilakukan.**
- Ikuti "Deploy preview & ukur dengan PageSpeed Insights" di README: PSI mobile 3 kali pada deploy preview, catat median FCP, LCP, TBT, CLS.
- Ambang keputusan: median Performance < 90 atau TBT > 300 ms berarti kandidat di bawah dikerjakan.
- Setelah repo punya remote GitHub, tambahkan Lighthouse CI (lhci) di GitHub Actions: build produksi, 3 run mobile, mode laporan (tidak menggagalkan CI). Belum dibuat karena repo ini belum punya remote.
- Kalau TBT tetap di atas 300 ms, sisa terbesar adalah hidrasi React. Kandidat berikutnya: tab widget (Radix Tabs) diganti tombol native, dan `cn` (10 KB) dikeluarkan dari komponen yang ada di beranda.

## 5. Indeks `/produk/*` setelah supplier asli terpasang

Sejak Phase 2.6 halaman `/produk/*` sudah berfungsi: formulir beli, daftar harga dan biaya admin, langkah transaksi, FAQ khusus produk, title dan meta description (`data/product-pages.ts`). Halamannya tetap noindex dan di luar sitemap karena harganya masih harga contoh dari mock. Harga contoh tidak boleh muncul di halaman yang diindeks.

Setelah harga diambil dari supplier asli: baca ulang jawaban FAQ (beberapa menggambarkan perilaku mock, misalnya denda dan jumlah bulan), tambahkan rute ke `INDEXABLE_ROUTES` di `lib/routes.ts`, lalu hapus `robots: noIndex` di `app/(site)/produk/[slug]/page.tsx`.

Voucher Game tetap di balik `gameEnabled: false` di `data/site.ts`: kartu, halaman (404 dari `proxy.ts`), dan semua link-nya tidak ada di production sampai produk game dari supplier dan S&K-nya siap.

## 6. Test hanya boleh menyentuh sandbox supplier

Begitu adapter supplier dan payment gateway asli dibuat, semua unit test dan E2E wajib memakai **sandbox** (atau mock), tidak pernah endpoint production. Satu transaksi uji ke production bisa memotong saldo deposit atau mengirim pulsa sungguhan.

**Yang harus dibuat.**
- Adapter memilih base URL dari variabel lingkungan terpisah per mode (mis. `PPOB_BASE_URL`), dengan default sandbox.
- Pengaman di adapter: kalau `NODE_ENV=test`, `CI` terisi, atau proses berjalan di bawah Playwright, adapter menolak berjalan (melempar error) saat base URL bukan sandbox.
- Kredensial sandbox dan production disimpan di variabel yang berbeda, dan CI hanya diberi kredensial sandbox.
- Test yang memastikan pengaman itu bekerja: konfigurasi production di lingkungan test harus gagal sebelum ada request keluar.

## 7. Lengkapi halaman admin

Sudah ada: pesanan yang perlu ditangani, daftar, pencarian, detail, dan pencatatan refund. Menunggu supplier asli dan database:
- Saldo Digiflazz terakhir dan peringatan jika menipis.
- Produk hasil sinkron: status, produk yang belum terpetakan, harga modal dan margin.
- Antrean `manual_review_queue`, dan catatan aksi admin yang tersimpan di database (sekarang catatan refund ikut hilang saat server dimulai ulang).
