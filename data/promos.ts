import { isDevelopment, site } from "./site"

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
  },
]

const activePromos = promos.filter((promo) => promo.active)

/** What the site may render: nothing in production until site.promosEnabled is true. */
export const visiblePromos = site.promosEnabled || isDevelopment ? activePromos : []
