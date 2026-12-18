import { z } from "zod"
import { errorResponse, json } from "@/lib/orders/http"
import { getOrderService } from "@/lib/orders/server"
import { orderIdSchema } from "@/lib/validations"

// TODO(payment-partner): implement the signature check documented by [PAYMENT_PARTNER]
// (usually an HMAC of the raw body with PAYMENT_GATEWAY_KEY, compared with crypto.timingSafeEqual),
// then map their payload to the schema below. Until then every call is refused, so nobody can
// mark an order as paid by posting to this URL.
// It will need the raw body (before JSON parsing) and the request headers.
function verifySignature(): boolean {
  return false
}

const eventSchema = z.object({
  orderId: orderIdSchema,
  event: z.enum(["paid", "failed", "expired"]),
})

export async function POST(request: Request) {
  const rawBody = await request.text()
  if (!verifySignature()) {
    return json({ error: "Invalid signature" }, 401)
  }

  let body: unknown
  try {
    body = JSON.parse(rawBody)
  } catch {
    return json({ error: "Invalid JSON" }, 400)
  }
  const parsed = eventSchema.safeParse(body)
  if (!parsed.success) return json({ error: "Invalid payload" }, 422)

  try {
    const order = await getOrderService().applyPaymentEvent(parsed.data.orderId, parsed.data.event)
    return json({ received: true, status: order.status })
  } catch (error) {
    return errorResponse(error, "api/webhooks/payment")
  }
}
