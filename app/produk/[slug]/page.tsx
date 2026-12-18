import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { StubPage, noIndex } from "@/components/layout/stub-page"
import { getService, services } from "@/data/products"

export function generateStaticParams() {
  return services.map((service) => ({ slug: service.slug }))
}

export async function generateMetadata({ params }: PageProps<"/produk/[slug]">): Promise<Metadata> {
  const service = getService((await params).slug)
  return {
    title: service ? service.name : "Produk tidak ditemukan",
    robots: noIndex,
  }
}

// TODO(phase-2): replace the stub with the expanded widget and SEO content, then add the
// route to INDEXABLE_ROUTES in lib/routes.ts.
export default async function ProductPage({ params }: PageProps<"/produk/[slug]">) {
  const service = getService((await params).slug)
  if (!service) notFound()

  return (
    <StubPage
      title={service.name}
      description={`Halaman khusus ${service.name.toLowerCase()} sedang kami siapkan. ${
        service.widgetTab ? "Untuk sekarang, transaksi bisa langsung dilakukan lewat formulir di beranda." : "Produk ini belum bisa dibeli di formulir beranda."
      }`}
    />
  )
}
