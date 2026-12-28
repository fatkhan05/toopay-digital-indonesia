import { Suspense } from "react"
import type { Metadata } from "next"
import { CheckoutForm } from "@/components/order/checkout-form"
import { promoCodesEnabled } from "@/data/promos"
import { OrderPageFrame, OrderSkeleton } from "@/components/order/order-page"
import { isMockMode, loadOrderFor } from "@/lib/orders/load"
import { privatePage } from "@/lib/routes"

export const metadata: Metadata = {
  title: "Checkout",
  robots: privatePage,
}

export default function Page({ params }: PageProps<"/checkout/[orderId]">) {
  return (
    <OrderPageFrame title="Periksa pesanan & pilih pembayaran" description="Belum ada uang yang ditagih. Pembayaran dibuat setelah Anda menekan tombol bayar.">
      <Suspense fallback={<OrderSkeleton />}>
        <Checkout params={params} />
      </Suspense>
    </OrderPageFrame>
  )
}

async function Checkout({ params }: Pick<PageProps<"/checkout/[orderId]">, "params">) {
  const order = await loadOrderFor("checkout", (await params).orderId)
  return <CheckoutForm order={order} isMock={isMockMode()} promoEnabled={promoCodesEnabled} />
}
