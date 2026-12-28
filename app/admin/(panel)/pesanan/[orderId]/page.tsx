import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { RowsSkeleton } from "@/components/admin/admin-page"
import { OrderDetail } from "@/components/admin/order-detail"
import { getAdminOrder } from "@/lib/admin/data"
import { ADMIN_ORDERS } from "@/lib/admin/paths"

export const metadata: Metadata = { title: "Detail pesanan" }

type Props = PageProps<"/admin/pesanan/[orderId]">

export default function Page({ params }: Props) {
  return (
    <>
      <Link href={ADMIN_ORDERS} className="inline-flex min-h-11 items-center text-[15px] font-semibold text-brand underline-offset-4 hover:underline">
        Kembali ke semua pesanan
      </Link>
      <Suspense fallback={<div className="mt-4"><RowsSkeleton label="Memuat detail pesanan" /></div>}>
        <Detail params={params} />
      </Suspense>
    </>
  )
}

async function Detail({ params }: Pick<Props, "params">) {
  const order = await getAdminOrder((await params).orderId)
  if (!order) return <NotFound />

  return <OrderDetail order={order} />
}

function NotFound() {
  return (
    <div className="mt-2">
      <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">Pesanan tidak ditemukan</h1>
      <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-ink-muted">
        Nomornya salah, atau pesanannya hilang karena server dimulai ulang. Cari lagi dari daftar semua pesanan.
      </p>
    </div>
  )
}
