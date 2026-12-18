import Link from "next/link"
import { cacheLife } from "next/cache"
import { MockNotice } from "@/components/shared/mock-notice"
import { formatRupiah } from "@/lib/format"
import { productLabel, productTotal } from "@/lib/ppob/labels"
import { getProvider } from "@/lib/ppob/provider"

const FEATURED_SKUS = [
  "pulsa-telkomsel-10000",
  "pulsa-indosat-25000",
  "data-xl-8gb",
  "pln-20000",
  "pln-50000",
  "ewallet-gopay-50000",
]

async function getFeaturedPrices() {
  "use cache"
  cacheLife("hours")
  const provider = getProvider()
  const products = await provider.getProducts({ skus: FEATURED_SKUS })
  const ordered = FEATURED_SKUS.flatMap((sku) => products.filter((product) => product.sku === sku))
  return { products: ordered, isMock: provider.isMock }
}

export async function PriceTransparency() {
  const { products, isMock } = await getFeaturedPrices()
  if (products.length === 0) return null

  return (
    <section aria-labelledby="harga-title" className="py-12 lg:py-20">
      <div className="mx-auto grid max-w-7xl items-start gap-8 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,38rem)] lg:gap-16 lg:px-8">
        <div className="lg:pt-6">
          <h2 id="harga-title" className="text-2xl leading-tight font-extrabold tracking-tight text-ink sm:text-3xl">
            Harga yang tampil adalah harga yang Anda bayar
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-ink-muted sm:text-base">
            Biaya admin ditulis terpisah di setiap produk lalu dijumlahkan ke total. Tidak ada biaya yang baru muncul setelah Anda menekan bayar.
          </p>
          <Link href="/#faq" className="mt-4 inline-flex min-h-11 items-center font-semibold text-brand underline-offset-4 hover:underline">
            Baca soal biaya admin di FAQ
          </Link>
        </div>

        <div className="rounded-card border border-line bg-white p-5 [--struk-bg:white] [--struk-inset:1.25rem] sm:p-6 sm:[--struk-inset:1.5rem]">
          <table className="w-full border-collapse text-left">
            <caption className="pb-4 text-left text-base font-bold text-ink">Contoh harga produk populer</caption>
            <thead>
              <tr className="text-[13px] text-ink-muted">
                <th scope="col" className="pb-3 font-semibold">Produk</th>
                <th scope="col" className="hidden pb-3 text-right font-semibold sm:table-cell">Harga</th>
                <th scope="col" className="hidden pb-3 text-right font-semibold sm:table-cell">Admin</th>
                <th scope="col" className="pb-3 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody>
              <tr aria-hidden="true">
                <td colSpan={4} className="pb-1">
                  <div className="struk-divider" />
                </td>
              </tr>
              {products.map((product) => (
                <tr key={product.sku} className="border-b border-dashed border-line last:border-b-0">
                  <th scope="row" className="py-3 pr-3 text-[15px] font-semibold text-ink">
                    {productLabel(product)}
                    <span className="mt-0.5 block text-[13px] font-normal text-ink-muted sm:hidden">
                      {formatRupiah(product.price)} + admin {formatRupiah(product.adminFee)}
                    </span>
                  </th>
                  <td className="hidden py-3 text-right text-[15px] whitespace-nowrap text-ink sm:table-cell">{formatRupiah(product.price)}</td>
                  <td className="hidden py-3 text-right text-[15px] whitespace-nowrap text-ink sm:table-cell">
                    {product.adminFee > 0 ? formatRupiah(product.adminFee) : "Rp 0"}
                  </td>
                  <td className="py-3 pl-3 text-right text-[15px] font-extrabold whitespace-nowrap text-ink">{formatRupiah(productTotal(product))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {isMock && <MockNotice className="mt-4" />}
        </div>
      </div>
    </section>
  )
}
