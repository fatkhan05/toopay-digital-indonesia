export type Testimonial = {
  id: string
  quote: string
  name: string
  /** What the customer bought, e.g. "Token PLN". */
  context: string
  /** Where the review can be verified, e.g. a Google Maps or Play Store link. */
  sourceHref?: string
  /** Placeholders render in development only and never in production. */
  isPlaceholder: boolean
}

export const testimonials: Testimonial[] = [
  {
    id: "placeholder-1",
    quote: "[Contoh – ganti dengan ulasan asli]",
    name: "[Nama pelanggan]",
    context: "[Produk yang dibeli]",
    isPlaceholder: true,
  },
  {
    id: "placeholder-2",
    quote: "[Contoh – ganti dengan ulasan asli]",
    name: "[Nama pelanggan]",
    context: "[Produk yang dibeli]",
    isPlaceholder: true,
  },
  {
    id: "placeholder-3",
    quote: "[Contoh – ganti dengan ulasan asli]",
    name: "[Nama pelanggan]",
    context: "[Produk yang dibeli]",
    isPlaceholder: true,
  },
]
