import { getOperator } from "@/lib/operators"
import { getGame } from "./catalog"
import { WALLETS, type Product } from "./types"

/** Full product name for summaries and receipts, e.g. "Pulsa Telkomsel 10.000". */
export function productLabel(product: Product): string {
  const operator = product.operatorId ? getOperator(product.operatorId)?.name : undefined
  const wallet = product.walletId ? WALLETS.find((item) => item.id === product.walletId)?.name : undefined

  switch (product.category) {
    case "pulsa":
      return `Pulsa ${operator ?? ""} ${product.name}`.replace(/\s+/g, " ")
    case "data":
      return `Paket Data ${operator ?? ""} ${product.name}`.replace(/\s+/g, " ")
    case "pln":
      return `Token PLN ${product.name}`
    case "ewallet":
      return `Saldo ${wallet ?? "E-Wallet"} ${product.name}`
    case "game":
      return `${getGame(product.gameId)?.name ?? "Voucher Game"} ${product.name}`
  }
}

export function productTotal(product: Pick<Product, "price" | "adminFee">): number {
  return product.price + product.adminFee
}
