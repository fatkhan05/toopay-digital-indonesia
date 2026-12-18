import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { paymentMethods } from "@/data/payment-methods"
import { getService } from "@/data/products"
import { cn } from "cn"
import { QuickTransactionWidget } from "./quick-transaction-widget"
import { homeTabs } from "./widget/tabs"

const subheadline =
  "Beli pulsa, token listrik, isi saldo e-wallet, dan bayar tagihan tanpa perlu daftar akun. Nama pelanggan dan total biaya tampil sebelum Anda bayar."

function PaymentMethods() {
  return (
    <div>
      <p className="text-sm font-semibold text-ink">Bayar pakai</p>
      {/* [PAYMENT LOGO] Names as text until logo files exist (public/icons/README.md). */}
      <ul className="mt-2 flex flex-wrap gap-2" aria-label="Metode pembayaran">
        {paymentMethods.map((method) => (
          <li
            key={method.id}
            data-placeholder="payment-logo"
            className="inline-flex h-8 items-center rounded-lg border border-line bg-white px-2.5 text-[13px] font-bold text-ink"
          >
            {method.name}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Hero({ isMock }: { isMock: boolean }) {
  return (
    <section aria-labelledby="hero-title" className="bg-canvas">
      <div className="mx-auto grid max-w-7xl gap-x-12 gap-y-6 px-4 pt-6 pb-10 sm:px-6 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:px-8 lg:pt-16 lg:pb-20">
        <div className="lg:col-start-1 lg:row-start-1 lg:self-end">
          <h1 id="hero-title" className="text-[32px] leading-[1.08] font-extrabold tracking-[-0.03em] text-balance text-ink sm:text-5xl lg:text-[58px]">
            Semua Pembayaran Dalam <span className="text-brand">Satu Platform</span>
          </h1>
          <p className="mt-5 hidden max-w-xl text-lg leading-relaxed text-ink-muted sm:block">{subheadline}</p>
        </div>

        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <QuickTransactionWidget tabs={homeTabs({ showGame: Boolean(getService("game")) })} isMock={isMock} />
        </div>

        <div className="flex flex-col gap-6 lg:col-start-1 lg:row-start-2 lg:self-start">
          <p className="text-[15px] leading-relaxed text-ink-muted sm:hidden">{subheadline}</p>
          <PaymentMethods />
          <div>
            <Link href="/cek-status" className={cn(buttonVariants({ variant: "outline" }), "h-12 rounded-full px-6")}>
              Cek Status Transaksi
            </Link>
            <p className="mt-2 text-sm text-ink-muted">Cukup pakai nomor pesanan atau nomor HP, tanpa login.</p>
          </div>
        </div>
      </div>
    </section>
  )
}
