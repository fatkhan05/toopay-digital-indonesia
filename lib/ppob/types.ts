import type { OperatorId } from "@/lib/operators"

export type ProductCategory = "pulsa" | "data" | "pln" | "ewallet"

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
  /** Card title, e.g. "10.000" or "8 GB". */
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
  /** Limit to a fixed list, used by the price transparency section. */
  skus?: string[]
}

export type BillType = "pln-prabayar" | "pln-pascabayar" | "bpjs" | "pdam" | "internet"

export type InquiryRequest = {
  type: BillType
  customerNo: string
}

export type InquiryResult = {
  type: BillType
  customerNo: string
  customerName: string
  details: { label: string; value: string }[]
  /** Present for postpaid bills: the amount due is fixed by the biller. */
  bill?: {
    sku: string
    period: string
    amount: number
    adminFee: number
  }
}

export type InquiryOutcome =
  | { ok: true; result: InquiryResult }
  | { ok: false; code: "not_found" | "unavailable"; message: string }

export type TransactionStatus = "pending_payment" | "processing" | "success" | "failed"

export type CreateTransactionInput = {
  /** Unique per order: the supplier uses it to reject duplicate submissions. */
  refId: string
  sku: string
  customerNo: string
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
  createTransaction(input: CreateTransactionInput): Promise<Transaction>
  getStatus(refId: string): Promise<Transaction | null>
}
