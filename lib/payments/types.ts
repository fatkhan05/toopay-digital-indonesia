import type { PaymentMethod } from "@/data/payment-methods"
import type { PaymentInstructions } from "@/lib/orders/types"

export type CreatePaymentInput = {
  orderId: string
  amount: number
  method: PaymentMethod
  expiresAt: number
}

export type CreatedPayment = {
  reference: string
  instructions: PaymentInstructions
}

/**
 * Contract for the payment partner ([PAYMENT_PARTNER]). Payment results never come back through
 * this interface: they arrive as server-side events (webhook, or the dev simulator for the mock).
 */
export interface PaymentGateway {
  readonly id: string
  readonly isMock: boolean
  createPayment(input: CreatePaymentInput): Promise<CreatedPayment>
}
