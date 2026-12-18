import { z } from "zod"
import { errorResponse, invalid, json, readJson } from "@/lib/orders/http"
import { getOrderService, isPaymentSimulatorEnabled } from "@/lib/orders/server"
import { toOrderView } from "@/lib/orders/view"
import type { PaymentEvent } from "@/lib/orders/service"
import { orderIdSchema, simulatePaymentSchema } from "@/lib/validations"

const bodySchema = simulatePaymentSchema.extend({ orderId: orderIdSchema })

const EVENTS: Record<z.infer<typeof simulatePaymentSchema>["outcome"], PaymentEvent> = {
  berhasil: "paid",
  gagal: "failed",
  kedaluwarsa: "expired",
}

/**
 * Development only: stands in for the payment gateway webhook while PAYMENT_GATEWAY=mock.
 * It goes through the same applyPaymentEvent as the real webhook, so the state machine is exercised.
 */
export async function POST(request: Request) {
  if (!isPaymentSimulatorEnabled()) return json({ error: "Not found" }, 404)

  const read = await readJson(request)
  if (!read.ok) return read.response
  const parsed = bodySchema.safeParse(read.body)
  if (!parsed.success) return invalid(parsed.error, "Data simulasi tidak valid.")

  try {
    const order = await getOrderService().applyPaymentEvent(parsed.data.orderId, EVENTS[parsed.data.outcome])
    return json({ order: toOrderView(order) })
  } catch (error) {
    return errorResponse(error, "api/dev/simulate-payment")
  }
}
