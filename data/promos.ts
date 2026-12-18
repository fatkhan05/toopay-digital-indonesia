import type { ServiceSlug } from "./products"
import { isDevelopment, site } from "./site"

/** How a promo code is checked and what it is worth. Enforced on the server only (lib/orders/promo.ts). */
export type PromoRule = {
  /** Upper case, letters and digits. */
  code: string
  /** ISO dates. null means the date is still a placeholder: the code cannot be redeemed. */
  startsAt: string | null
  endsAt: string | null
  /** Measured against price + late fees + admin fee, before discount and payment fee. */
  minTransaction: number
  services: ServiceSlug[] | "all"
  /** Number of paid or pending orders that may use the code. */
  quota: number
  discount: { kind: "flat"; amount: number } | { kind: "percent"; basisPoints: number; max: number }
  /** Test codes for the mock gateway only; never accepted with a real payment gateway. */
  testOnly?: boolean
}

export type Promo = {
  id: string
  /** Main line, with the amount highlighted in yellow by the banner. */
  headline: string
  amount: string
  condition: string
  /** Code the visitor copies and enters at checkout. */
  code: string
  validUntil: string
  termsHref: string
  active: boolean
  /** null until marketing confirms code, dates and discount: the banner can show, the code cannot be redeemed. */
  rule: PromoRule | null
}

// Values from the design reference. Code and end date are placeholders until marketing confirms them.
export const promos: Promo[] = [
  {
    id: "diskon-10rb",
    headline: "Diskon hingga",
    amount: "Rp 10.000",
    condition: "untuk transaksi minimal Rp 50.000",
    code: "[KODE_PROMO]",
    validUntil: "[tanggal]",
    termsHref: "/syarat-ketentuan#promo",
    active: true,
    rule: null,
  },
]

/** Codes for testing every promo rule with the mock gateway. See README "Kode promo uji". */
export const TEST_PROMO_RULES: PromoRule[] = [
  {
    code: "UJI10RB",
    startsAt: "2026-01-01T00:00:00+07:00",
    endsAt: "2099-12-31T23:59:59+07:00",
    minTransaction: 50_000,
    services: "all",
    quota: 1_000,
    discount: { kind: "percent", basisPoints: 1_000, max: 10_000 },
    testOnly: true,
  },
  {
    code: "UJIPLN",
    startsAt: "2026-01-01T00:00:00+07:00",
    endsAt: "2099-12-31T23:59:59+07:00",
    minTransaction: 20_000,
    services: ["pln"],
    quota: 1_000,
    discount: { kind: "flat", amount: 2_000 },
    testOnly: true,
  },
  {
    code: "UJILAMA",
    startsAt: "2026-01-01T00:00:00+07:00",
    endsAt: "2026-01-31T23:59:59+07:00",
    minTransaction: 0,
    services: "all",
    quota: 1_000,
    discount: { kind: "flat", amount: 5_000 },
    testOnly: true,
  },
  {
    code: "UJIHABIS",
    startsAt: "2026-01-01T00:00:00+07:00",
    endsAt: "2099-12-31T23:59:59+07:00",
    minTransaction: 0,
    services: "all",
    quota: 0,
    discount: { kind: "flat", amount: 5_000 },
    testOnly: true,
  },
]

const activePromos = promos.filter((promo) => promo.active)

/** What the site may render: nothing in production until site.promosEnabled is true. */
export const visiblePromos = site.promosEnabled || isDevelopment ? activePromos : []

/** The checkout promo field and endpoint follow the same switch as the banner. */
export const promoCodesEnabled = site.promosEnabled || isDevelopment

/** Rules the server may accept. Test codes only while the payment gateway is a mock. */
export function redeemablePromoRules({ includeTestCodes }: { includeTestCodes: boolean }): PromoRule[] {
  const live = activePromos.flatMap((promo) => (promo.rule ? [promo.rule] : []))
  return includeTestCodes ? [...live, ...TEST_PROMO_RULES] : live
}
