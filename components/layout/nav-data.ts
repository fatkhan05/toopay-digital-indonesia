import { services } from "@/data/products"

export type NavLink = { href: string; label: string; description?: string }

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
