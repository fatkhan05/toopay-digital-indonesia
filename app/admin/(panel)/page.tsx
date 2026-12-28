import type { Metadata } from "next"
import { Suspense } from "react"
import { AdminPage, RowsSkeleton } from "@/components/admin/admin-page"
import { EmptyState, OrderTable } from "@/components/admin/order-table"
import { getAttentionQueue } from "@/lib/admin/data"

export const metadata: Metadata = { title: "Perlu ditangani" }

export default function Page() {
  return (
    <AdminPage title="Perlu ditangani" description="Pesanan yang sudah dibayar tetapi belum beres. Yang paling lama menunggu ada di atas.">
      <Suspense fallback={<RowsSkeleton label="Memuat pesanan yang perlu ditangani" />}>
        <Queue />
      </Suspense>
    </AdminPage>
  )
}

async function Queue() {
  const { queue, hasOrders } = await getAttentionQueue()
  if (queue.length > 0) return <OrderTable rows={queue} label="Pesanan yang perlu ditangani" />
  return hasOrders ? (
    <EmptyState title="Tidak ada yang perlu ditangani">Pesanan muncul di sini kalau refund-nya belum dikirim, atau supplier belum menjawab 5 menit setelah dibayar.</EmptyState>
  ) : (
    <EmptyState title="Belum ada pesanan">Pesanan pembeli tampil begitu dibuat. Yang perlu ditangani akan masuk ke daftar ini.</EmptyState>
  )
}
