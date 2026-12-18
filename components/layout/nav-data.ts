import { services } from "@/data/products"

export type NavLink = { href: string; label: string; description?: string }

/** Shared by the server nav and its client links: a value exported from a "use client" file would arrive as a reference. */
export const topLink =
  "relative inline-flex h-11 items-center rounded-lg px-3 text-[15px] font-medium text-ink transition-colors hover:text-brand focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-brand/45"

export const productLinks: NavLink[] = services.map((service) => ({
  href: `/produk/${service.slug}`,
  label: service.name,
  description: service.description,
}))

export const helpLinks: NavLink[] = [
  { href: "/cek-status", label: "Cek Status Transaksi", description: "Lacak pesanan dengan nomor pesanan atau nomor HP" },
  { href: "/#faq", label: "Pertanyaan Umum", description: "Biaya admin, refund, dan lama proses" },
  { href: "/kebijakan-refund", label: "Kebijakan Refund", description: "Kapan dan bagaimana dana dikembalikan" },
]
