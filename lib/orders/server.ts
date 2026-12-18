import "server-only"

import { getPaymentGateway } from "@/lib/payments/gateway"
import { getProvider } from "@/lib/ppob/provider"
import { createRateLimiter, type RateLimiter } from "@/lib/rate-limit"
import { createOrderService, type OrderService } from "./service"
import { createOrderStore, type OrderStore } from "./store"

// Kept on globalThis so dev hot reloads do not wipe orders or counters. TEMPORARY, see store.ts.
const globals = globalThis as unknown as {
  __toopayOrderStore?: OrderStore
  __toopayRateLimiters?: Record<"createOrder" | "lookupByClient" | "lookupByPhone", RateLimiter>
}

const store = (globals.__toopayOrderStore ??= createOrderStore())

export const rateLimiters = (globals.__toopayRateLimiters ??= {
  createOrder: createRateLimiter({ limit: 60, windowMs: 10 * 60_000 }),
  lookupByClient: createRateLimiter({ limit: 20, windowMs: 10 * 60_000 }),
  // Per phone number, so the 4-character suffix cannot be brute-forced from many addresses.
  lookupByPhone: createRateLimiter({ limit: 5, windowMs: 15 * 60_000 }),
})

let service: OrderService | null = null

export function getOrderService(): OrderService {
  service ??= createOrderService({ provider: getProvider(), gateway: getPaymentGateway(), store })
  return service
}

export function isPaymentSimulatorEnabled(): boolean {
  return process.env.NODE_ENV === "development" && getPaymentGateway().isMock
}
