import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { QuickTransactionWidget } from "@/components/home/quick-transaction-widget"
import { serviceTabs } from "@/components/home/widget/tabs"
import { PriceList } from "@/components/product/price-list"
import { FaqList } from "@/components/shared/faq-list"
import { Skeleton } from "@/components/ui/skeleton"
import { productPages } from "@/data/product-pages"
import { getService, services, type Service } from "@/data/products"
import { getProvider } from "@/lib/ppob/provider"
import { noIndex } from "@/lib/routes"

// Unknown or hidden slugs never reach this page: proxy.ts answers them with a real 404 before rendering,
// because with Cache Components a notFound() here would arrive after a 200 shell had been sent.
// The pages stay out of INDEXABLE_ROUTES until prices come from the real supplier (docs/backlog.md).
//
// The slug is read inside <Suspense> so every /produk/* link shares one prefetched shell (Partial
// Prefetching). Slugs from generateStaticParams are prerendered whole, so a first visit gets full HTML.

type Params = PageProps<"/produk/[slug]">["params"]

export function generateStaticParams() {
  return services.map((service) => ({ slug: service.slug }))
}

export async function generateMetadata({ params }: PageProps<"/produk/[slug]">): Promise<Metadata> {
  const service = getService((await params).slug)
  if (!service) return { title: "Produk tidak ditemukan", robots: noIndex }
  const page = productPages[service.slug]
  return { title: page.title, description: page.description, robots: noIndex }
}

async function serviceFrom(params: Params): Promise<Service> {
  const service = getService((await params).slug)
  if (!service) notFound()
  return service
}

async function ProductHero({ params, isMock }: { params: Params; isMock: boolean }) {
  const service = await serviceFrom(params)
  const page = productPages[service.slug]

  return (
    <>
      <div className="lg:col-start-1 lg:row-start-1">
        <nav aria-label="Lokasi halaman" className="text-sm text-ink-muted">
          <Link href="/" className="inline-flex min-h-11 items-center font-semibold text-brand underline-offset-4 hover:underline">
            Beranda
          </Link>
          <span aria-hidden="true" className="px-2">/</span>
          <span aria-current="page">{service.name}</span>
        </nav>
        <h1 id="produk-title" className="mt-2 text-[32px] leading-[1.1] font-extrabold tracking-[-0.03em] text-balance text-ink sm:text-5xl">
          {page.heading}
        </h1>
        <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-muted sm:text-lg">{page.intro}</p>
      </div>

      <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <QuickTransactionWidget tabs={serviceTabs(service.slug)} isMock={isMock} title={`Beli ${service.name}`} />
      </div>

      <div className="lg:col-start-1 lg:row-start-2 lg:self-start">
        <h2 className="text-lg font-extrabold tracking-tight text-ink">Langkah transaksi</h2>
        <ol className="mt-3 flex flex-col gap-3">
          {page.steps.map((step, index) => (
            <li key={step} className="flex gap-3 text-[15px] leading-relaxed text-ink">
              <span aria-hidden="true" className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-bold text-white">
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      </div>
    </>
  )
}

function HeroFallback() {
  return (
    <>
      <div className="flex flex-col gap-3 lg:col-start-1 lg:row-start-1">
        <Skeleton className="h-11 w-40 bg-white" />
        <Skeleton className="h-10 w-4/5 bg-white sm:h-14" />
        <Skeleton className="h-16 w-full max-w-xl bg-white" />
      </div>
      <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <div role="status" aria-label="Memuat formulir" className="flex h-[26rem] flex-col gap-3 rounded-card bg-white p-5 shadow-widget sm:p-6">
          <Skeleton className="h-11 rounded-xl bg-canvas" />
          <Skeleton className="h-11 rounded-xl bg-canvas" />
          <Skeleton className="h-40 rounded-xl bg-canvas" />
        </div>
      </div>
      <div className="flex flex-col gap-3 lg:col-start-1 lg:row-start-2">
        <Skeleton className="h-6 w-44 bg-white" />
        <Skeleton className="h-28 w-full max-w-xl bg-white" />
      </div>
    </>
  )
}

async function ProductPrices({ params }: { params: Params }) {
  const service = await serviceFrom(params)
  return <PriceList slug={service.slug} />
}

async function ProductFaq({ params }: { params: Params }) {
  const service = await serviceFrom(params)
  return (
    <>
      <h2 id="faq-title" className="text-2xl leading-tight font-extrabold tracking-tight text-ink sm:text-3xl">
        Pertanyaan soal {service.name}
      </h2>
      <FaqList items={productPages[service.slug].faq} name="faq-produk" idPrefix="faq" />
    </>
  )
}

export default function ProductPage({ params }: PageProps<"/produk/[slug]">) {
  const { isMock } = getProvider()

  return (
    <>
      <section aria-labelledby="produk-title" className="bg-canvas">
        <div className="mx-auto grid max-w-7xl gap-x-12 gap-y-6 px-4 pt-6 pb-10 sm:px-6 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:grid-rows-[auto_1fr] lg:px-8 lg:pt-14 lg:pb-16">
          <Suspense fallback={<HeroFallback />}>
            <ProductHero params={params} isMock={isMock} />
          </Suspense>
        </div>
      </section>

      <section aria-labelledby="harga-title" className="py-12 lg:py-16">
        <div className="mx-auto grid max-w-7xl items-start gap-8 px-4 sm:px-6 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-16 lg:px-8">
          <div>
            <h2 id="harga-title" className="text-2xl leading-tight font-extrabold tracking-tight text-ink sm:text-3xl">
              Harga dan biaya admin
            </h2>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-muted sm:text-base">
              Biaya admin tertulis terpisah lalu dijumlahkan ke total. Biaya metode bayar tampil saat Anda memilih metode di halaman pembayaran.
            </p>
          </div>
          <Suspense fallback={<Skeleton className="h-72 rounded-card bg-canvas" />}>
            <ProductPrices params={params} />
          </Suspense>
        </div>
      </section>

      <section aria-labelledby="faq-title" className="border-t border-line bg-canvas py-12 lg:py-16">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-16 lg:px-8">
          <Suspense fallback={<Skeleton className="h-56 rounded-card bg-white lg:col-span-2" />}>
            <ProductFaq params={params} />
          </Suspense>
        </div>
      </section>
    </>
  )
}
