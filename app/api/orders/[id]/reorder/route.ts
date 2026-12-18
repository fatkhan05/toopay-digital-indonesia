import { errorResponse, json, rateLimited } from "@/lib/orders/http"
import { getOrderService, rateLimiters } from "@/lib/orders/server"
import { toOrderView } from "@/lib/orders/view"
import { clientKey } from "@/lib/rate-limit"
import { orderIdSchema } from "@/lib/validations"

/**
 * "Buat pesanan baru" for an expired or failed order: a new DRAFT with the same product and number.
 * No body: the old order supplies the SKU and number, and the price is looked up again.
 */
export async function POST(request: Request, { params }: RouteContext<"/api/orders/[id]/reorder">) {
  const limit = rateLimiters.createOrder.check(clientKey(request))
  if (!limit.ok) return rateLimited(limit)

  const id = orderIdSchema.safeParse((await params).id)
  if (!id.success) return json({ error: "Pesanan tidak ditemukan.", code: "order_not_found" }, 404)

  try {
    const order = await getOrderService().reorder(id.data)
    return json({ order: toOrderView(order) }, 201)
  } catch (error) {
    return errorResponse(error, "api/orders/[id]/reorder")
  }
}
