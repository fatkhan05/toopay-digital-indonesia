import { Suspense } from "react"
import type { Metadata } from "next"
import { Skeleton } from "@/components/ui/skeleton"
import { OrderPageFrame } from "@/components/order/order-page"
import { TransactionStatus } from "@/components/order/transaction-status"
import { loadOrderFor } from "@/lib/orders/load"
import { privatePage } from "@/lib/routes"

export const metadata: Metadata = {
  title: "Status Transaksi",
  robots: privatePage,
}

export default function Page({ params }: PageProps<"/transaksi/[orderId]">) {
  return (
    <OrderPageFrame>
      <Suspense fallback={<StatusSkeleton />}>
        <Status params={params} />
      </Suspense>
    </OrderPageFrame>
  )
}

async function Status({ params }: Pick<PageProps<"/transaksi/[orderId]">, "params">) {
  const order = await loadOrderFor("transaksi", (await params).orderId)
  return <TransactionStatus initial={order} />
}

function StatusSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      <p className="sr-only" role="status">
        Memuat status transaksi
      </p>
      <div className="rounded-card border border-line bg-white p-8">
        <Skeleton className="h-6 w-32 rounded-full" />
        <Skeleton className="mt-3 h-8 w-2/3" />
        <Skeleton className="mt-3 h-4 w-full max-w-xl" />
        <div className="mt-8 grid gap-4 sm:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-10" />
          ))}
        </div>
      </div>
      <div className="mx-auto w-full max-w-xl rounded-card border border-line bg-white p-8">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="mt-6 h-4 w-full" />
        <Skeleton className="mt-2 h-4 w-3/4" />
        <Skeleton className="mt-6 h-8 w-1/2" />
      </div>
    </div>
  )
}
