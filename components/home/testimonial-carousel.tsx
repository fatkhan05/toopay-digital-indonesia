"use client"

import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, useCarousel } from "@/components/ui/carousel"
import type { Testimonial } from "@/data/testimonials"

/** Hidden when every review already fits on screen, so there are no buttons that do nothing. */
function Controls() {
  const { canScrollPrev, canScrollNext } = useCarousel()
  if (!canScrollPrev && !canScrollNext) return null
  return (
    <div className="mt-5 flex justify-end gap-2">
      <CarouselPrevious className="static translate-y-0" />
      <CarouselNext className="static translate-y-0" />
    </div>
  )
}

// No autoplay: slides move only when the visitor asks, so slow readers never lose their place.
export default function TestimonialCarousel({ items }: { items: Testimonial[] }) {
  return (
    <Carousel opts={{ align: "start" }} aria-label="Ulasan pelanggan" className="mt-8">
      <CarouselContent>
        {items.map((item, index) => (
          <CarouselItem key={item.id} aria-label={`Ulasan ${index + 1} dari ${items.length}`} className="basis-[88%] sm:basis-1/2 lg:basis-1/3">
            <figure className="flex h-full flex-col rounded-card border border-line bg-white p-6">
              <blockquote className="text-base leading-relaxed text-ink">{item.quote}</blockquote>
              <figcaption className="mt-auto pt-5">
                <p className="font-bold text-ink">{item.name}</p>
                <p className="text-sm text-ink-muted">{item.context}</p>
                {item.sourceHref && (
                  <a href={item.sourceHref} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-brand underline-offset-4 hover:underline">
                    Lihat ulasan asli
                  </a>
                )}
              </figcaption>
            </figure>
          </CarouselItem>
        ))}
      </CarouselContent>
      <Controls />
    </Carousel>
  )
}
