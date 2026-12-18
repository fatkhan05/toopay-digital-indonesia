import "server-only"

import { MockPaymentGateway } from "./mock-gateway"
import type { PaymentGateway } from "./types"

let instance: PaymentGateway | null = null

/**
 * Picks the payment partner from PAYMENT_GATEWAY. A real implementation reads its key from
 * PAYMENT_GATEWAY_KEY and its results arrive through app/api/webhooks/payment.
 */
export function getPaymentGateway(): PaymentGateway {
  if (instance) return instance

  const id = process.env.PAYMENT_GATEWAY ?? "mock"
  switch (id) {
    case "mock":
      instance = new MockPaymentGateway()
      break
    default:
      throw new Error(`Unknown PAYMENT_GATEWAY "${id}". Supported values: mock.`)
  }
  return instance
}
