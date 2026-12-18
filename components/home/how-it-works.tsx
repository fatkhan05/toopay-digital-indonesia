import { FlowStepper } from "@/components/shared/flow-stepper"

export function HowItWorks() {
  return (
    <section aria-labelledby="cara-title" className="border-y border-line bg-canvas py-12 lg:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
          <h2 id="cara-title" className="text-2xl leading-tight font-extrabold tracking-tight text-ink sm:text-3xl">
            Cara Mudah Menggunakan Toopay
          </h2>
          <p className="max-w-md text-[15px] text-ink-muted sm:text-base">Tiga langkah, tanpa daftar akun. Langkah yang sama tampil lagi di halaman status pesanan.</p>
        </div>
        <FlowStepper
          label="Langkah transaksi di Toopay"
          className="mt-8 lg:mt-10"
          steps={[
            {
              title: "Pilih produk, isi nomor",
              description: "Nama pelanggan dan total biaya tampil sebelum Anda bayar.",
              state: "guide",
            },
            {
              title: "Bayar dengan metode pilihan",
              description: "QRIS, transfer virtual account bank, atau e-wallet.",
              state: "guide",
            },
            {
              title: "Transaksi berhasil",
              description: "Token atau nomor seri tampil di halaman transaksi. Simpan nomor pesanan untuk cek status.",
              state: "guide",
            },
          ]}
        />
      </div>
    </section>
  )
}
