import "server-only"

import { getOrderService } from "@/lib/orders/server"
import { orderIdSchema } from "@/lib/validations"
import { requireAdmin } from "./guard"
import { attentionQueue, findOrders, pageOfOrders, toAdminDetail, toAdminRow, type AdminOrderDetail, type AdminOrderRow } from "./view"

// The only way admin pages reach orders. Every function checks access itself.

/** Supplier status checks per opening of the queue, oldest orders first. */
const MAX_STATUS_CHECKS = 10

export async function getAttentionQueue(): Promise<{ queue: AdminOrderRow[]; hasOrders: boolean }> {
  await requireAdmin()
  const service = getOrderService()
  const now = Date.now()
  const slow = attentionQueue(await service.listOrders(), now).filter((row) => row.attention === "slow")
  // A stored status goes stale once the buyer closes the page. Ask again before calling an order stuck,
  // or a finished one could be refunded by mistake.
  await Promise.all(slow.slice(0, MAX_STATUS_CHECKS).map((row) => service.getOrder(row.id)))
  const orders = await service.listOrders()
  return { queue: attentionQueue(orders, now), hasOrders: orders.length > 0 }
}

export async function getOrderPage(filter: { status?: string; page?: string }) {
  await requireAdmin()
  return pageOfOrders(await getOrderService().listOrders(), filter, Date.now())
}

/** Reads one order the way the receipt page does, so opening it also checks the supplier status. */
export async function getAdminOrder(rawId: string): Promise<AdminOrderDetail | null> {
  await requireAdmin()
  const id = orderIdSchema.safeParse(rawId)
  if (!id.success) return null
  const order = await getOrderService().getOrder(id.data)
  return order ? toAdminDetail(order, Date.now()) : null
}

export async function searchAdminOrders(query: string): Promise<AdminOrderRow[]> {
  await requireAdmin()
  const now = Date.now()
  return findOrders(await getOrderService().listOrders(), query)
    .slice(0, 20)
    .map((order) => toAdminRow(order, now))
}

export async function recordRefund(rawId: string, reference: string): Promise<void> {
  const { email } = await requireAdmin()
  await getOrderService().recordRefund(orderIdSchema.parse(rawId), { reference, recordedBy: email })
}
