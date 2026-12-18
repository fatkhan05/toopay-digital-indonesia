"use client"

import dynamic from "next/dynamic"
import { Skeleton } from "@/components/ui/skeleton"
import type { Testimonial } from "@/data/testimonials"

// Below the fold: the carousel and its embla dependency load in a separate chunk.
const TestimonialCarousel = dynamic(() => import("./testimonial-carousel"), {
  loading: () => (
    <div role="status" aria-label="Memuat ulasan" className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Skeleton className="h-48 rounded-card bg-canvas" />
      <Skeleton className="hidden h-48 rounded-card bg-canvas sm:block" />
      <Skeleton className="hidden h-48 rounded-card bg-canvas lg:block" />
    </div>
  ),
})

export function TestimonialsLazy({ items }: { items: Testimonial[] }) {
  return <TestimonialCarousel items={items} />
}
