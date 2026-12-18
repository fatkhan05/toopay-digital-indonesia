import { errorResponse, invalid, json, rateLimited, readJson } from "@/lib/orders/http"
import { getOrderService, rateLimiters } from "@/lib/orders/server"
import { toOrderView } from "@/lib/orders/view"
import { clientKey } from "@/lib/rate-limit"
import { createOrderSchema } from "@/lib/validations"

/** Creates a DRAFT order. Body: { sku, customerNo }. The price is looked up here, never taken from the client. */
export async function POST(request: Request) {
  const limit = rateLimiters.createOrder.check(clientKey(request))
  if (!limit.ok) return rateLimited(limit)

  const read = await readJson(request)
  if (!read.ok) return read.response
  const parsed = createOrderSchema.safeParse(read.body)
  if (!parsed.success) return invalid(parsed.error, "Data pesanan tidak valid.")

  try {
    const order = await getOrderService().createOrder(parsed.data)
    return json({ order: toOrderView(order) }, 201)
  } catch (error) {
    return errorResponse(error, "api/orders")
  }
}
