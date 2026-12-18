import { promoCodesEnabled } from "@/data/promos"
import { errorResponse, invalid, json, rateLimited, readJson } from "@/lib/orders/http"
import { getOrderService, rateLimiters } from "@/lib/orders/server"
import { toOrderView } from "@/lib/orders/view"
import { clientKey } from "@/lib/rate-limit"
import { orderIdSchema, promoCodeSchema } from "@/lib/validations"

const DISABLED = { error: "Kode promo belum tersedia.", code: "promo_disabled" }
const NOT_FOUND = { error: "Pesanan tidak ditemukan.", code: "order_not_found" }

/** Applies a promo code to a DRAFT order. Body: { code }. The discount is computed here and again at confirm. */
export async function POST(request: Request, { params }: RouteContext<"/api/orders/[id]/promo">) {
  if (!promoCodesEnabled) return json(DISABLED, 404)
  const id = orderIdSchema.safeParse((await params).id)
  if (!id.success) return json(NOT_FOUND, 404)

  // Both limits count every attempt, so codes cannot be guessed by spreading tries over orders or addresses.
  const byClient = rateLimiters.promoByClient.check(clientKey(request))
  if (!byClient.ok) return rateLimited(byClient)
  const byOrder = rateLimiters.promoByOrder.check(id.data)
  if (!byOrder.ok) return rateLimited(byOrder)

  const read = await readJson(request)
  if (!read.ok) return read.response
  const parsed = promoCodeSchema.safeParse(read.body)
  if (!parsed.success) return invalid(parsed.error, "Kode promo tidak valid.")

  try {
    const order = await getOrderService().applyPromo(id.data, parsed.data.code)
    return json({ order: toOrderView(order) })
  } catch (error) {
    return errorResponse(error, "api/orders/[id]/promo")
  }
}

export async function DELETE(_request: Request, { params }: RouteContext<"/api/orders/[id]/promo">) {
  if (!promoCodesEnabled) return json(DISABLED, 404)
  const id = orderIdSchema.safeParse((await params).id)
  if (!id.success) return json(NOT_FOUND, 404)

  try {
    const order = await getOrderService().removePromo(id.data)
    return json({ order: toOrderView(order) })
  } catch (error) {
    return errorResponse(error, "api/orders/[id]/promo")
  }
}
