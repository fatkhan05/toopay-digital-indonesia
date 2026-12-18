import { errorResponse, invalid, json, readJson } from "@/lib/orders/http"
import { getOrderService } from "@/lib/orders/server"
import { toOrderView } from "@/lib/orders/view"
import { confirmOrderSchema, orderIdSchema } from "@/lib/validations"

/**
 * DRAFT -> MENUNGGU_PEMBAYARAN. Body: { paymentMethod, shownTotal, idempotencyKey, contactPhone? }.
 * The price is recalculated here; shownTotal is only compared, to stop when it changed.
 */
export async function POST(request: Request, { params }: RouteContext<"/api/orders/[id]/confirm">) {
  const id = orderIdSchema.safeParse((await params).id)
  if (!id.success) return json({ error: "Pesanan tidak ditemukan.", code: "order_not_found" }, 404)

  const read = await readJson(request)
  if (!read.ok) return read.response
  const parsed = confirmOrderSchema.safeParse(read.body)
  if (!parsed.success) return invalid(parsed.error, "Data pembayaran tidak valid.")

  try {
    const order = await getOrderService().confirmOrder(id.data, parsed.data)
    return json({ order: toOrderView(order) })
  } catch (error) {
    return errorResponse(error, "api/orders/[id]/confirm")
  }
}
