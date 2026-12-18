import type { Metadata } from "next"
import { StubPage, noIndex } from "@/components/layout/stub-page"

export const metadata: Metadata = {
  title: "Cek Status Transaksi",
  robots: noIndex,
}

// TODO(phase-2): build this page, then add it to INDEXABLE_ROUTES in lib/routes.ts.
export default function Page() {
  return <StubPage title="Cek Status Transaksi" description="Pengecekan status dengan nomor pesanan atau nomor HP sedang kami bangun. Jika butuh bantuan sekarang, hubungi CS dengan menyertakan nomor pesanan." />
}
