import "server-only"

import { promoCodesEnabled, redeemablePromoRules } from "@/data/promos"
import { site } from "@/data/site"
import { getNotifier } from "@/lib/notify/notifier"
import { getPaymentGateway } from "@/lib/payments/gateway"
import { getProvider } from "@/lib/ppob/provider"
import { createRateLimiter, type RateLimiter } from "@/lib/rate-limit"
import { createOrderService, type OrderService } from "./service"
import { createOrderStore, type OrderStore } from "./store"

// Kept on globalThis so dev hot reloads do not wipe orders or counters. TEMPORARY, see store.ts.
type LimiterName = "createOrder" | "lookupByClient" | "lookupByPhone" | "promoByClient" | "promoByOrder" | "accountCheck"

const globals = globalThis as unknown as {
  __toopayOrderStore?: OrderStore
  __toopayRateLimiters?: Partial<Record<LimiterName, RateLimiter>>
}

const store = (globals.__toopayOrderStore ??= createOrderStore())

const limiters = (globals.__toopayRateLimiters ??= {})
// Filled one by one so a limiter added later also appears after a dev hot reload.
limiters.createOrder ??= createRateLimiter({ limit: 60, windowMs: 10 * 60_000 })
limiters.lookupByClient ??= createRateLimiter({ limit: 20, windowMs: 10 * 60_000 })
// Per phone number, so the 4-character suffix cannot be brute-forced from many addresses.
limiters.lookupByPhone ??= createRateLimiter({ limit: 5, windowMs: 15 * 60_000 })
// Promo codes: per address and per order, so codes cannot be guessed by trying many.
limiters.promoByClient ??= createRateLimiter({ limit: 15, windowMs: 10 * 60_000 })
limiters.promoByOrder ??= createRateLimiter({ limit: 6, windowMs: 30 * 60_000 })
limiters.accountCheck ??= createRateLimiter({ limit: 40, windowMs: 10 * 60_000 })

export const rateLimiters = limiters as Record<LimiterName, RateLimiter>

let service: OrderService | null = null

export function getOrderService(): OrderService {
  service ??= createOrderService({
    provider: getProvider(),
    gateway: getPaymentGateway(),
    store,
    notifier: getNotifier(),
    promoRules: () => (promoCodesEnabled ? redeemablePromoRules({ includeTestCodes: getPaymentGateway().isMock }) : []),
    site: { name: site.name, url: site.url, refundDays: site.refundDays },
  })
  return service
}

export function isPaymentSimulatorEnabled(): boolean {
  return process.env.NODE_ENV === "development" && getPaymentGateway().isMock
}

/** The dev outbox shows what the mock notifier recorded. Never in production. */
export function isOutboxEnabled(): boolean {
  return process.env.NODE_ENV === "development" && getNotifier().isMock
}
