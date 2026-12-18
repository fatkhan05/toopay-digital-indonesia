import type { Metadata } from "next"
import { StubPage, noIndex } from "@/components/layout/stub-page"

export const metadata: Metadata = {
  title: "Syarat & Ketentuan",
  robots: noIndex,
}

// TODO(phase-2): build this page, then add it to INDEXABLE_ROUTES in lib/routes.ts.
export default function Page() {
  return <StubPage title="Syarat & Ketentuan" description="Syarat dan ketentuan penggunaan layanan Toopay, termasuk ketentuan promo, sedang kami siapkan." />
}
