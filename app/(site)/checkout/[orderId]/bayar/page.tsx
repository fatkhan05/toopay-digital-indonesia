import { Suspense } from "react"
import type { Metadata } from "next"
import { OrderPageFrame, OrderSkeleton } from "@/components/order/order-page"
import { PaymentPanel } from "@/components/order/payment-panel"
import { PaymentSimulator } from "@/components/order/payment-simulator"
import { isMockMode, loadOrderFor } from "@/lib/orders/load"
import { isPaymentSimulatorEnabled } from "@/lib/orders/server"
import { privatePage } from "@/lib/routes"

export const metadata: Metadata = {
  title: "Pembayaran",
  robots: privatePage,
}

export default function Page({ params }: PageProps<"/checkout/[orderId]/bayar">) {
  return (
    <OrderPageFrame title="Selesaikan pembayaran">
      <Suspense fallback={<OrderSkeleton />}>
        <Payment params={params} />
      </Suspense>
    </OrderPageFrame>
  )
}

async function Payment({ params }: Pick<PageProps<"/checkout/[orderId]/bayar">, "params">) {
  const order = await loadOrderFor("bayar", (await params).orderId)
  // The NODE_ENV check is inlined at build time, so production bundles drop the simulator entirely.
  const simulator = process.env.NODE_ENV === "development" && isPaymentSimulatorEnabled() ? <PaymentSimulator orderId={order.id} /> : null
  return <PaymentPanel initial={order} isMock={isMockMode()} simulator={simulator} />
}
