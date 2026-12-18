import { isDevelopment } from "@/data/site"
import { testimonials } from "@/data/testimonials"
import { TestimonialsLazy } from "./testimonials-lazy"

/** Production shows only real, verifiable reviews; placeholders appear in development only. */
export function Testimonials() {
  const items = testimonials.filter((item) => !item.isPlaceholder || isDevelopment)
  if (items.length === 0) return null
  const onlyPlaceholders = items.every((item) => item.isPlaceholder)

  return (
    <section aria-labelledby="ulasan-title" className="py-12 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 id="ulasan-title" className="text-2xl leading-tight font-extrabold tracking-tight text-ink sm:text-3xl">
          Kata pelanggan Toopay
        </h2>
        {onlyPlaceholders && (
          <p className="mt-3 inline-block rounded-lg bg-pending-soft px-3 py-1.5 text-sm font-semibold text-pending">
            Mode development: bagian ini tersembunyi di production sampai ada ulasan asli.
          </p>
        )}
        <TestimonialsLazy items={items} />
      </div>
    </section>
  )
}
