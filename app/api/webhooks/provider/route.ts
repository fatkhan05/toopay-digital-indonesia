import { json } from "@/lib/orders/http"

// TODO(supplier): when a real PPOB supplier is connected, verify its callback signature
// (PPOB_API_KEY), parse the payload, and call getOrderService().getOrder(refId) so the order
// reconciles with the supplier. Until then the order service polls the supplier on every read,
// and this endpoint refuses all calls.
export async function POST() {
  return json({ error: "Invalid signature" }, 401)
}
