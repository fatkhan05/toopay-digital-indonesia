import "server-only"

import { connection } from "next/server"
import { notFound, redirect } from "next/navigation"
import { getPaymentGateway } from "@/lib/payments/gateway"
import { getProvider } from "@/lib/ppob/provider"
import { orderIdSchema } from "@/lib/validations"
import { getOrderService } from "./server"
import type { OrderView } from "./types"
import { toOrderView } from "./view"

export type OrderPage = "checkout" | "bayar" | "transaksi"

/** The one page that fits an order's status. */
export function pagePathFor(order: Pick<OrderView, "id" | "status">): string {
  if (order.status === "DRAFT") return `/checkout/${order.id}`
  if (order.status === "MENUNGGU_PEMBAYARAN") return `/checkout/${order.id}/bayar`
  return `/transaksi/${order.id}`
}

/** Loads the order for a page, 404s for unknown IDs, and redirects when the order belongs on another page. */
export async function loadOrderFor(page: OrderPage, rawId: string): Promise<OrderView> {
  await connection()
  const id = orderIdSchema.safeParse(rawId)
  if (!id.success) notFound()
  const order = await getOrderService().getOrder(id.data)
  if (!order) notFound()

  const view = toOrderView(order)
  const target = pagePathFor(view)
  const here = page === "checkout" ? `/checkout/${view.id}` : page === "bayar" ? `/checkout/${view.id}/bayar` : `/transaksi/${view.id}`
  if (target !== here) redirect(target)
  return view
}

export function isMockMode(): boolean {
  return getProvider().isMock || getPaymentGateway().isMock
}
