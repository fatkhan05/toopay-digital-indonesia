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

## 2. Validasi kode promo di checkout

Selama belum ada, `promosEnabled` di `data/site.ts` tetap `false`, sehingga banner promo, tombol salin kode, dan menu "Promo" tidak tampil di production.

**Yang harus dibuat.**
- Kolom kode promo di halaman checkout (opsional, bisa dikosongkan).
- Aturan promo di server: masa berlaku, minimal transaksi, produk yang termasuk, kuota, satu kode per transaksi.
- Diskon dihitung ulang di server saat order dibuat dan saat konfirmasi, sama seperti harga. Nilai diskon dari client tidak pernah dipakai.
- Pesan yang jelas kalau kode tidak berlaku, habis kuota, atau belum memenuhi minimal transaksi.
- Rate limit percobaan kode supaya kode tidak bisa ditebak.
- Isi `[KODE_PROMO]` dan `[tanggal]` di `data/promos.ts`, lengkapi bagian Promo di Syarat & Ketentuan, lalu set `promosEnabled: true`.

## 3. Cakupan cek placeholder untuk halaman struk

`npm run check:placeholders` membuat pesanan contoh lewat API untuk memindai halaman checkout dan pembayaran. Halaman `/transaksi/[orderId]` baru tampil setelah pembayaran, dan production sengaja tidak punya simulator, jadi halaman itu belum ikut dipindai. Setelah payment gateway sandbox terpasang, tambahkan pesanan berbayar dari sandbox ke skrip.
