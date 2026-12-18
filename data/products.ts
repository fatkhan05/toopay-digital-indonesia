import { isDevelopment, site } from "./site"

// Public service catalogue: drives the service grid, header search, product pages and sitemap.
// Prices and denominations come from the PPOB provider, never from this file.

export type ServiceSlug = "pulsa" | "pln" | "pdam" | "bpjs" | "e-wallet" | "internet" | "game"

export type WidgetTab = "pulsa" | "data" | "pln" | "tagihan" | "ewallet"

export type Service = {
  slug: ServiceSlug
  name: string
  /** Fits a 4-column grid at 390px. */
  shortName: string
  description: string
  /** Extra words people type in search, e.g. "token" for PLN. */
  keywords: string[]
  /** The widget tab a visitor most likely wants. Game vouchers have no widget tab yet. */
  widgetTab?: WidgetTab
}

const allServices: Service[] = [
  {
    slug: "pulsa",
    name: "Pulsa & Data",
    shortName: "Pulsa & Data",
    description: "Isi ulang pulsa dan paket data",
    keywords: ["pulsa", "paket data", "kuota", "internet hp", "telkomsel", "indosat", "xl", "axis", "tri", "smartfren", "by.u"],
    widgetTab: "pulsa",
  },
  {
    slug: "pln",
    name: "PLN",
    shortName: "PLN",
    description: "Token listrik dan tagihan PLN pascabayar",
    keywords: ["token", "listrik", "pln", "prabayar", "pascabayar", "meteran"],
    widgetTab: "pln",
  },
  {
    slug: "pdam",
    name: "PDAM",
    shortName: "PDAM",
    description: "Bayar tagihan air PDAM",
    keywords: ["air", "pdam", "tagihan air"],
    widgetTab: "tagihan",
  },
  {
    slug: "bpjs",
    name: "BPJS Kesehatan",
    shortName: "BPJS",
    description: "Bayar iuran BPJS Kesehatan",
    keywords: ["bpjs", "iuran", "kesehatan", "jkn"],
    widgetTab: "tagihan",
  },
  {
    slug: "e-wallet",
    name: "E-Wallet",
    shortName: "E-Wallet",
    description: "Isi saldo GoPay, OVO, DANA, ShopeePay, LinkAja",
    keywords: ["gopay", "ovo", "dana", "shopeepay", "linkaja", "saldo", "top up", "dompet digital"],
    widgetTab: "ewallet",
  },
  {
    slug: "internet",
    name: "Internet & TV Kabel",
    shortName: "Internet",
    description: "Bayar tagihan internet rumah dan TV kabel",
    keywords: ["internet", "wifi", "indihome", "tv kabel", "tagihan internet"],
    widgetTab: "tagihan",
  },
  {
    slug: "game",
    name: "Voucher Game",
    shortName: "Game",
    description: "Top up diamond, UC, dan voucher game",
    keywords: ["game", "diamond", "voucher", "uc", "top up game"],
  },
]

/** Services the site may show. Everything that lists or links to a service reads this, so a hidden one disappears everywhere. */
export const services = allServices.filter((service) => service.slug !== "game" || site.gameEnabled || isDevelopment)

export function getService(slug: string): Service | undefined {
  return services.find((service) => service.slug === slug)
}

export function searchServices(query: string): Service[] {
  const q = query.trim().toLowerCase()
  if (!q) return []
  return services.filter(
    (service) =>
      service.name.toLowerCase().includes(q) ||
      service.description.toLowerCase().includes(q) ||
      service.keywords.some((keyword) => keyword.includes(q))
  )
}
