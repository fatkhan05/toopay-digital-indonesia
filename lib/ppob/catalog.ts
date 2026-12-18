import type { BillType } from "./types"

// Client-safe catalogue data: billers and games the forms let people choose from.
// Mock lists for now. In Phase 3 they come from the supplier's product list.

export type Biller = { id: string; name: string }

export const PDAM_BILLERS: Biller[] = [
  { id: "kota-bandung", name: "PDAM Kota Bandung" },
  { id: "kota-surabaya", name: "PDAM Kota Surabaya" },
  { id: "kota-semarang", name: "PDAM Kota Semarang" },
  { id: "kota-medan", name: "PDAM Kota Medan" },
  { id: "kota-makassar", name: "PDAM Kota Makassar" },
  { id: "kab-bogor", name: "PDAM Kabupaten Bogor" },
]

export const INTERNET_PROVIDERS: Biller[] = [
  { id: "indihome", name: "IndiHome" },
  { id: "biznet", name: "Biznet" },
  { id: "first-media", name: "First Media" },
  { id: "mnc-play", name: "MNC Play" },
  { id: "myrepublic", name: "MyRepublic" },
]

/** Bill types where the buyer picks a biller first. */
export const BILLERS: Partial<Record<BillType, Biller[]>> = {
  pdam: PDAM_BILLERS,
  internet: INTERNET_PROVIDERS,
}

export function getBiller(type: BillType, id: string | undefined): Biller | undefined {
  return id ? BILLERS[type]?.find((biller) => biller.id === id) : undefined
}

/** BPJS Kesehatan can be paid up to a year ahead. */
export const BPJS_MAX_MONTHS = 12

export type GameId = "mlbb" | "freefire" | "genshin"

export type NumberRule = { label: string; min: number; max: number; hint: string }

export type Game = {
  id: GameId
  name: string
  /** In-game currency, e.g. "Diamond". */
  currency: string
  userId: NumberRule
  /** Second identifier some games need: a numeric zone or a server picked from a list. */
  zone?: ({ kind: "number" } & NumberRule) | { kind: "select"; label: string; hint: string; options: { value: string; label: string }[] }
}

export const GAMES: Game[] = [
  {
    id: "mlbb",
    name: "Mobile Legends",
    currency: "Diamond",
    userId: { label: "User ID", min: 6, max: 12, hint: "Ketuk foto profil di game. User ID tertulis sebelum tanda kurung." },
    zone: { kind: "number", label: "Zone ID", min: 4, max: 5, hint: "Angka di dalam tanda kurung, setelah User ID." },
  },
  {
    id: "freefire",
    name: "Free Fire",
    currency: "Diamond",
    userId: { label: "Player ID", min: 8, max: 12, hint: "Tertera di bawah nama, di halaman profil game." },
  },
  {
    id: "genshin",
    name: "Genshin Impact",
    currency: "Genesis Crystal",
    userId: { label: "UID", min: 9, max: 10, hint: "Tertera di pojok kanan bawah layar game." },
    zone: {
      kind: "select",
      label: "Server",
      hint: "Server tempat akun Anda bermain.",
      options: [
        { value: "asia", label: "Asia" },
        { value: "america", label: "America" },
        { value: "europe", label: "Europe" },
        { value: "tw-hk-mo", label: "TW, HK, MO" },
      ],
    },
  },
]

export function getGame(id: string | undefined): Game | undefined {
  return GAMES.find((game) => game.id === id)
}

/** "Server Asia" or "Zone 1234", as shown in summaries. */
export function zoneLabel(game: Game, zoneId: string | undefined): string | undefined {
  if (!game.zone || !zoneId) return undefined
  if (game.zone.kind === "select") return game.zone.options.find((option) => option.value === zoneId)?.label
  return zoneId
}

// Bill SKUs carry the biller or the number of months, so an order is fully described by sku + customer number.
//   bill-pln-pascabayar, bill-bpjs-3, bill-pdam-kota-bandung, bill-internet-indihome

export type BillSku = { type: Exclude<BillType, "pln-prabayar">; billerId?: string; months?: number }

export function billSku({ type, billerId, months }: BillSku): string {
  if (type === "bpjs") return `bill-bpjs-${months ?? 1}`
  if (type === "pdam" || type === "internet") return `bill-${type}-${billerId}`
  return `bill-${type}`
}

export function parseBillSku(sku: string): BillSku | null {
  if (sku === "bill-pln-pascabayar") return { type: "pln-pascabayar" }
  const bpjs = /^bill-bpjs-(\d{1,2})$/.exec(sku)
  if (bpjs) {
    const months = Number(bpjs[1])
    return months >= 1 && months <= BPJS_MAX_MONTHS ? { type: "bpjs", months } : null
  }
  for (const type of ["pdam", "internet"] as const) {
    const prefix = `bill-${type}-`
    if (sku.startsWith(prefix)) {
      const billerId = sku.slice(prefix.length)
      return getBiller(type, billerId) ? { type, billerId } : null
    }
  }
  return null
}
