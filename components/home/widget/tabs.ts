import type { ServiceSlug, WidgetTab } from "@/data/products"
import { parseBillSku, type GameId } from "@/lib/ppob/catalog"
import type { BillType, WalletId } from "@/lib/ppob/types"

// Plain module (no "use client"): server pages pick the tabs, the client widget renders them.

export type WidgetTabConfig = {
  value: WidgetTab
  label: string
  /** For the Tagihan tab: which bill types it offers. One type hides the picker. */
  billTypes?: Exclude<BillType, "pln-prabayar">[]
}

const ALL_BILLS: Exclude<BillType, "pln-prabayar">[] = ["pln-pascabayar", "bpjs", "pdam", "internet"]

export function homeTabs({ showGame }: { showGame: boolean }): WidgetTabConfig[] {
  const tabs: WidgetTabConfig[] = [
    { value: "pulsa", label: "Pulsa" },
    { value: "data", label: "Data" },
    { value: "pln", label: "PLN" },
    { value: "tagihan", label: "Tagihan", billTypes: ALL_BILLS },
    { value: "ewallet", label: "E-Wallet" },
  ]
  return showGame ? [...tabs, { value: "game", label: "Game" }] : tabs
}

/** The form on /produk/[slug]: only what that product sells. */
export function serviceTabs(slug: ServiceSlug): WidgetTabConfig[] {
  switch (slug) {
    case "pulsa":
      return [
        { value: "pulsa", label: "Pulsa" },
        { value: "data", label: "Paket Data" },
      ]
    case "pln":
      return [
        { value: "pln", label: "Token" },
        { value: "tagihan", label: "Tagihan", billTypes: ["pln-pascabayar"] },
      ]
    case "bpjs":
    case "pdam":
    case "internet":
      return [{ value: "tagihan", label: "Tagihan", billTypes: [slug] }]
    case "e-wallet":
      return [{ value: "ewallet", label: "E-Wallet" }]
    case "game":
      return [{ value: "game", label: "Voucher Game" }]
  }
}

/** What "Beli lagi" stores before opening the product page. Never put in a URL. */
export type Prefill = { sku: string; customerNo: string; zoneId?: string }

export type PrefillTarget = Prefill & {
  tab: WidgetTab
  billType?: Exclude<BillType, "pln-prabayar">
  billerId?: string
  months?: number
  walletId?: WalletId
  gameId?: GameId
}

export function prefillTarget(prefill: Prefill): PrefillTarget | null {
  const { sku } = prefill
  if (sku.startsWith("pulsa-")) return { ...prefill, tab: "pulsa" }
  if (sku.startsWith("data-")) return { ...prefill, tab: "data" }
  if (sku.startsWith("pln-")) return { ...prefill, tab: "pln" }
  if (sku.startsWith("ewallet-")) return { ...prefill, tab: "ewallet", walletId: sku.split("-")[1] as WalletId }
  if (sku.startsWith("game-")) return { ...prefill, tab: "game", gameId: sku.split("-")[1] as GameId }
  const bill = parseBillSku(sku)
  if (bill) return { ...prefill, tab: "tagihan", billType: bill.type, billerId: bill.billerId, months: bill.months }
  return null
}

export const PREFILL_KEY = "toopay:prefill"
