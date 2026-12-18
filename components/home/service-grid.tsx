import Link from "next/link"
import { ServiceIcon } from "@/components/shared/service-icon"
import { services } from "@/data/products"

export function ServiceGrid() {
  return (
    <section aria-labelledby="layanan-title" className="py-12 lg:py-20">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-12 lg:px-8">
        <div>
          <h2 id="layanan-title" className="text-2xl leading-tight font-extrabold tracking-tight text-ink sm:text-3xl">
            Layanan Lengkap untuk Kebutuhan Anda
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-muted sm:text-base">
            Pilih layanan untuk melihat produk, harga, dan biaya adminnya.
          </p>
        </div>
        <ul className="grid grid-cols-4 gap-x-2 gap-y-4 sm:gap-4">
          {services.map((service) => (
            <li key={service.slug}>
              <Link
                href={`/produk/${service.slug}`}
                className="group flex h-full flex-col items-center gap-2 rounded-2xl px-1 py-3 text-center transition-[background-color,transform] duration-200 hover:-translate-y-0.5 hover:bg-brand-soft active:translate-y-0 active:bg-brand-soft-strong sm:items-start sm:p-4 sm:text-left"
              >
                <ServiceIcon slug={service.slug} className="size-14 group-hover:bg-white sm:size-12" />
                <span className="text-[13px] leading-tight font-bold text-ink sm:hidden">{service.shortName}</span>
                <span className="hidden text-base font-bold text-ink sm:block">{service.name}</span>
                <span className="hidden text-sm leading-snug text-ink-muted sm:block">{service.description}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
