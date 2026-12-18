import { cacheLife } from "next/cache"
import { MockNotice } from "@/components/shared/mock-notice"
import type { ServiceSlug } from "@/data/products"
import { BILL_RULES } from "@/lib/bill-rules"
import { formatRupiah } from "@/lib/format"
import { OPERATORS } from "@/lib/operators"
import { GAMES } from "@/lib/ppob/catalog"
import { productTotal } from "@/lib/ppob/labels"
import { getProvider } from "@/lib/ppob/provider"
import { WALLETS, type BillType, type Product } from "@/lib/ppob/types"

type PriceGroup = { id: string; title: string; products: Product[] }
type BillFeeRow = { type: Exclude<BillType, "pln-prabayar">; label: string; adminFee: number; per: "month" | "payment" }

const BILL_TYPES: Partial<Record<ServiceSlug, Exclude<BillType, "pln-prabayar">>> = {
  pln: "pln-pascabayar",
  bpjs: "bpjs",
  pdam: "pdam",
  internet: "internet",
}

function byGroup<T extends { id: string; name: string }>(
  items: T[],
  products: Product[],
  key: (product: Product) => string | undefined,
  title: (item: T) => string
): PriceGroup[] {
  return items
    .map((item) => ({ id: item.id, title: title(item), products: products.filter((product) => key(product) === item.id) }))
    .filter((group) => group.products.length > 0)
}

async function getServicePrices(slug: ServiceSlug) {
  "use cache"
  cacheLife("hours")
  const provider = getProvider()
  let groups: PriceGroup[] = []

  switch (slug) {
    case "pulsa": {
      const [pulsa, data] = await Promise.all([provider.getProducts({ category: "pulsa" }), provider.getProducts({ category: "data" })])
      groups = [
        ...byGroup(OPERATORS, pulsa, (product) => product.operatorId, (operator) => `Pulsa ${operator.name}`),
        ...byGroup(OPERATORS, data, (product) => product.operatorId, (operator) => `Paket Data ${operator.name}`).map((group) => ({ ...group, id: `data-${group.id}` })),
      ]
      break
    }
    case "pln":
      groups = [{ id: "token", title: "Token listrik", products: await provider.getProducts({ category: "pln" }) }]
      break
    case "e-wallet":
      groups = byGroup(WALLETS, await provider.getProducts({ category: "ewallet" }), (product) => product.walletId, (wallet) => `Saldo ${wallet.name}`)
      break
    case "game":
      groups = byGroup(GAMES, await provider.getProducts({ category: "game" }), (product) => product.gameId, (game) => game.name)
      break
  }

  const billType = BILL_TYPES[slug]
  const billFee: BillFeeRow | null = billType ? { type: billType, label: BILL_RULES[billType].label, ...(await provider.getBillFee(billType)) } : null

  return { groups, billFee, isMock: provider.isMock }
}

/** `group` is the heading above the table; a description that only repeats it (e.g. "Pulsa Telkomsel") is left out. */
function PriceTable({ products, group }: { products: Product[]; group: string }) {
  return (
    <table className="w-full border-collapse text-left">
      <caption className="sr-only">Harga {group}</caption>
      <thead>
        <tr className="text-[13px] text-ink-muted">
          <th scope="col" className="pb-2 font-semibold">Produk</th>
          <th scope="col" className="hidden pb-2 text-right font-semibold sm:table-cell">Harga</th>
          <th scope="col" className="hidden pb-2 text-right font-semibold sm:table-cell">Admin</th>
          <th scope="col" className="pb-2 text-right font-semibold">Total</th>
        </tr>
      </thead>
      <tbody>
        {products.map((product) => (
          <tr key={product.sku} className="border-t border-dashed border-line">
            <th scope="row" className="py-3 pr-3 text-[15px] font-semibold text-ink">
              {product.name}
              {product.description && product.description !== group && <span className="mt-0.5 block text-[13px] font-normal text-ink-muted">{product.description}</span>}
              <span className="mt-0.5 block text-[13px] font-normal text-ink-muted sm:hidden">
                {formatRupiah(product.price)} + admin {formatRupiah(product.adminFee)}
              </span>
            </th>
            <td className="hidden py-3 text-right text-[15px] whitespace-nowrap text-ink sm:table-cell">{formatRupiah(product.price)}</td>
            <td className="hidden py-3 text-right text-[15px] whitespace-nowrap text-ink sm:table-cell">{formatRupiah(product.adminFee)}</td>
            <td className="py-3 pl-3 text-right text-[15px] font-extrabold whitespace-nowrap text-ink">{formatRupiah(productTotal(product))}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export async function PriceList({ slug }: { slug: ServiceSlug }) {
  const { groups, billFee, isMock } = await getServicePrices(slug)
  if (groups.length === 0 && !billFee) return null
  // One group shows open; several groups fold so a long operator list does not push the FAQ far down.
  const foldable = groups.length > 1

  return (
    <div className="flex flex-col gap-4">
      {billFee && (
        <div className="rounded-card border border-line bg-white p-5 [--struk-bg:white] [--struk-inset:1.25rem] sm:p-6 sm:[--struk-inset:1.5rem]" data-testid="bill-fee">
          <h3 className="text-base font-bold text-ink">{billFee.label}</h3>
          <div className="struk-divider my-3" aria-hidden="true" />
          <dl className="flex items-baseline justify-between gap-4 text-[15px]">
            <dt className="text-ink-muted">Biaya admin</dt>
            <dd className="font-extrabold text-ink">
              {formatRupiah(billFee.adminFee)} {billFee.per === "month" ? "per bulan tagihan" : "per pembayaran"}
            </dd>
          </dl>
          <p className="mt-3 text-[13px] leading-relaxed text-ink-muted">
            Jumlah tagihan berbeda untuk setiap pelanggan. Rinciannya{billFee.per === "month" ? ", termasuk denda kalau ada," : ""} tampil setelah nomor dicek dan sebelum Anda membayar.
          </p>
        </div>
      )}

      {groups.map((group, index) =>
        foldable ? (
          <details key={group.id} open={index === 0} className="group rounded-card border border-line bg-white px-5 sm:px-6">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-4 text-base font-bold text-ink hover:text-brand focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-brand/45 [&::-webkit-details-marker]:hidden">
              {group.title}
              <span className="text-[13px] font-semibold text-ink-muted">{group.products.length} pilihan</span>
            </summary>
            <div className="pb-4">
              <PriceTable products={group.products} group={group.title} />
            </div>
          </details>
        ) : (
          <div key={group.id} className="rounded-card border border-line bg-white p-5 sm:p-6">
            <h3 className="pb-3 text-base font-bold text-ink">{group.title}</h3>
            <PriceTable products={group.products} group={group.title} />
          </div>
        )
      )}

      {isMock && <MockNotice />}
    </div>
  )
}
