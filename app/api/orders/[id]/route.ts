import { errorResponse, json } from "@/lib/orders/http"
import { getOrderService } from "@/lib/orders/server"
import { toOrderView } from "@/lib/orders/view"
import { orderIdSchema } from "@/lib/validations"

/** Read-only: clients poll this. Status changes come from payment events and supplier results on the server. */
export async function GET(_request: Request, { params }: RouteContext<"/api/orders/[id]">) {
  const id = orderIdSchema.safeParse((await params).id)
  if (!id.success) return json({ error: "Pesanan tidak ditemukan.", code: "order_not_found" }, 404)

  try {
    const order = await getOrderService().getOrder(id.data)
    if (!order) return json({ error: "Pesanan tidak ditemukan.", code: "order_not_found" }, 404)
    return json({ order: toOrderView(order) })
  } catch (error) {
    return errorResponse(error, "api/orders/[id]")
  }
}
