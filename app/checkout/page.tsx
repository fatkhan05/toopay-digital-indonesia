import type { Metadata } from "next"
import { StubPage, noIndex } from "@/components/layout/stub-page"

export const metadata: Metadata = {
  title: "Checkout",
  robots: noIndex,
}

// TODO(phase-2): build this page, then add it to INDEXABLE_ROUTES in lib/routes.ts.
export default function Page() {
  return <StubPage title="Checkout" description="Ringkasan pesanan dan pilihan metode pembayaran sedang kami bangun. Belum ada transaksi yang dibuat dan belum ada dana yang terpotong." />
}
