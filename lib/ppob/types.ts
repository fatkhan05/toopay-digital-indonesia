import type { OperatorId } from "@/lib/operators"
import type { GameId } from "./catalog"

export type ProductCategory = "pulsa" | "data" | "pln" | "ewallet" | "game"

export type WalletId = "gopay" | "ovo" | "dana" | "shopeepay" | "linkaja"

export const WALLETS: { id: WalletId; name: string }[] = [
  { id: "gopay", name: "GoPay" },
  { id: "ovo", name: "OVO" },
  { id: "dana", name: "DANA" },
  { id: "shopeepay", name: "ShopeePay" },
  { id: "linkaja", name: "LinkAja" },
]

export type Product = {
  sku: string
  category: ProductCategory
  operatorId?: OperatorId
  walletId?: WalletId
  gameId?: GameId
  /** Card title, e.g. "10.000", "8 GB" or "86 Diamond". */
  name: string
  /** Secondary line, e.g. "Masa aktif 30 hari". */
  description?: string
  /** Face value the customer receives (pulsa, token, saldo). */
  nominal: number
  /** What Toopay charges for the product, before the admin fee. */
  price: number
  adminFee: number
}

export type ProductFilter = {
  category?: ProductCategory
  operatorId?: OperatorId
  walletId?: WalletId
  gameId?: GameId
  /** Limit to a fixed list, used by the price transparency section. */
  skus?: string[]
}

export type BillType = "pln-prabayar" | "pln-pascabayar" | "bpjs" | "pdam" | "internet"

export type InquiryRequest = {
  type: BillType
  customerNo: string
  /** PDAM region or internet provider. */
  billerId?: string
  /** BPJS: how many months to pay, starting with the current one. */
  months?: number
}

/** One billing month. Penalty is the late fee the biller adds to an overdue month. */
export type BillLine = { period: string; amount: number; penalty: number }

export type Bill = {
  sku: string
  /** "Desember 2026" or "Oktober – Desember 2026". */
  period: string
  lines: BillLine[]
  /** Sum of the monthly amounts, without penalties. */
  amount: number
  penalty: number
  /** Total admin fee for this payment (some billers charge it per month). */
  adminFee: number
}

export type InquiryResult = {
  type: BillType
  customerNo: string
  customerName: string
  details: { label: string; value: string }[]
  /** Present for postpaid bills: the amount due is fixed by the biller. */
  bill?: Bill
}

export type InquiryErrorCode = "not_found" | "unavailable" | "already_paid" | "not_issued"

export type InquiryOutcome = { ok: true; result: InquiryResult } | { ok: false; code: InquiryErrorCode; message: string }

/** Account name checks before a top-up: e-wallet holder or game nickname. */
export type AccountCheckRequest =
  | { kind: "ewallet"; walletId: WalletId; customerNo: string }
  | { kind: "game"; gameId: GameId; userId: string; zoneId?: string }

export type AccountCheckOutcome =
  | { ok: true; name: string; details: { label: string; value: string }[] }
  | { ok: false; code: "not_found" | "unavailable"; message: string }

/** How a biller charges its admin fee, for the price list on product pages. */
export type BillFee = { adminFee: number; per: "month" | "payment" }

export type TransactionStatus = "pending_payment" | "processing" | "success" | "failed"

export type CreateTransactionInput = {
  /** Unique per order: the supplier uses it to reject duplicate submissions. */
  refId: string
  sku: string
  customerNo: string
  zoneId?: string
}

export type Transaction = {
  refId: string
  sku: string
  customerNo: string
  status: TransactionStatus
  /** Token number for PLN or serial number from the supplier, once successful. */
  serialNumber?: string
  message?: string
  updatedAt: string
}

/**
 * Contract every PPOB supplier implementation fulfils (mock, Digiflazz, Tripay, ...).
 * The UI and API routes only talk to this interface, so swapping suppliers never touches them.
 */
export interface PpobProvider {
  readonly id: string
  readonly isMock: boolean
  getProducts(filter?: ProductFilter): Promise<Product[]>
  inquiry(request: InquiryRequest): Promise<InquiryOutcome>
  checkAccount(request: AccountCheckRequest): Promise<AccountCheckOutcome>
  getBillFee(type: Exclude<BillType, "pln-prabayar">): Promise<BillFee>
  createTransaction(input: CreateTransactionInput): Promise<Transaction>
  getStatus(refId: string): Promise<Transaction | null>
}
