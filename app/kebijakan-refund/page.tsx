import type { Metadata } from "next"
import { StubPage, noIndex } from "@/components/layout/stub-page"

export const metadata: Metadata = {
  title: "Kebijakan Refund",
  robots: noIndex,
}

// TODO(phase-2): build this page, then add it to INDEXABLE_ROUTES in lib/routes.ts.
export default function Page() {
  return <StubPage title="Kebijakan Refund" description="Rincian kapan dan bagaimana dana dikembalikan jika transaksi gagal sedang kami siapkan." />
}
