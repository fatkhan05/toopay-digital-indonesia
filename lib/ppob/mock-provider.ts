import "server-only"

import { OPERATORS } from "@/lib/operators"
import {
  WALLETS,
  type BillType,
  type CreateTransactionInput,
  type InquiryOutcome,
  type InquiryRequest,
  type PpobProvider,
  type Product,
  type ProductFilter,
  type Transaction,
} from "./types"

// Test-only supplier. Prices are invented for development and the UI labels them as examples.
// Test numbers (see README "Nomor uji"):
// - ending in 0000: inquiry returns "not found"
// - ending in 9999: inquiry simulates a biller outage
// - ending in 1111: the supplier rejects the transaction after payment, which triggers a refund

const PULSA_NOMINALS = [5_000, 10_000, 20_000, 25_000, 50_000, 100_000]
const DATA_PACKAGES = [
  { gb: 3, days: 7, price: 16_000 },
  { gb: 8, days: 30, price: 45_000 },
  { gb: 15, days: 30, price: 68_000 },
  { gb: 30, days: 30, price: 99_000 },
]
const PLN_NOMINALS = [20_000, 50_000, 100_000, 200_000, 500_000, 1_000_000]
const EWALLET_NOMINALS = [20_000, 50_000, 100_000, 200_000, 500_000]
const PLN_ADMIN_FEE = 2_500
const EWALLET_ADMIN_FEE = 1_000
const BILL_ADMIN_FEE = 2_500
const SETTLE_MS = 3_000

const BILL_LABELS: Record<BillType, string> = {
  "pln-prabayar": "Token PLN",
  "pln-pascabayar": "PLN Pascabayar",
  bpjs: "BPJS Kesehatan",
  pdam: "PDAM",
  internet: "Internet & TV Kabel",
}

const numberFormat = new Intl.NumberFormat("id-ID")

function pulsaPrice(nominal: number): number {
  return nominal + 500 + Math.round((nominal * 0.02) / 100) * 100
}

function buildCatalog(): Product[] {
  const products: Product[] = []

  for (const operator of OPERATORS) {
    for (const nominal of PULSA_NOMINALS) {
      products.push({
        sku: `pulsa-${operator.id}-${nominal}`,
        category: "pulsa",
        operatorId: operator.id,
        name: numberFormat.format(nominal),
        description: `Pulsa ${operator.name}`,
        nominal,
        price: pulsaPrice(nominal),
        adminFee: 0,
      })
    }
    for (const pack of DATA_PACKAGES) {
      products.push({
        sku: `data-${operator.id}-${pack.gb}gb`,
        category: "data",
        operatorId: operator.id,
        name: `${pack.gb} GB`,
        description: `Masa aktif ${pack.days} hari`,
        nominal: pack.price,
        price: pack.price,
        adminFee: 0,
      })
    }
  }

  for (const nominal of PLN_NOMINALS) {
    products.push({
      sku: `pln-${nominal}`,
      category: "pln",
      name: numberFormat.format(nominal),
      description: "Token listrik",
      nominal,
      price: nominal,
      adminFee: PLN_ADMIN_FEE,
    })
  }

  for (const wallet of WALLETS) {
    for (const nominal of EWALLET_NOMINALS) {
      products.push({
        sku: `ewallet-${wallet.id}-${nominal}`,
        category: "ewallet",
        walletId: wallet.id,
        name: numberFormat.format(nominal),
        description: `Saldo ${wallet.name}`,
        nominal,
        price: nominal,
        adminFee: EWALLET_ADMIN_FEE,
      })
    }
  }

  return products
}

const CATALOG = buildCatalog()

function wait(min: number, max: number): Promise<void> {
  const ms = min + Math.floor(Math.random() * (max - min))
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** Stable pseudo-random number per customer number, so repeated inquiries agree. */
function hashOf(value: string): number {
  let hash = 0
  for (const char of value) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return hash
}

function currentPeriod(): string {
  return new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(new Date())
}

// Supplier-side transactions live in memory only. TEMPORARY, like the order store: lost on restart.
const globalStore = globalThis as unknown as { __toopayMockTransactions?: Map<string, Transaction & { createdAt: number }> }
const transactions = (globalStore.__toopayMockTransactions ??= new Map())

export class MockProvider implements PpobProvider {
  readonly id = "mock"
  readonly isMock = true

  async getProducts(filter: ProductFilter = {}): Promise<Product[]> {
    await wait(150, 400)
    return CATALOG.filter(
      (product) =>
        (!filter.category || product.category === filter.category) &&
        (!filter.operatorId || product.operatorId === filter.operatorId) &&
        (!filter.walletId || product.walletId === filter.walletId) &&
        (!filter.skus || filter.skus.includes(product.sku))
    )
  }

  async inquiry({ type, customerNo }: InquiryRequest): Promise<InquiryOutcome> {
    await wait(600, 1200)

    if (customerNo.endsWith("0000")) {
      return {
        ok: false,
        code: "not_found",
        message: "Nomor pelanggan tidak ditemukan. Periksa lagi angkanya di tagihan atau meteran Anda.",
      }
    }
    if (customerNo.endsWith("9999")) {
      return {
        ok: false,
        code: "unavailable",
        message: `Layanan ${BILL_LABELS[type]} sedang gangguan dari pihak biller. Coba lagi beberapa menit lagi.`,
      }
    }

    const hash = hashOf(customerNo)
    const customerName = `PELANGGAN UJI ${customerNo.slice(-4)}`
    const power = ["R1 / 900 VA", "R1 / 1.300 VA", "R1 / 2.200 VA"][hash % 3]

    if (type === "pln-prabayar") {
      return {
        ok: true,
        result: {
          type,
          customerNo,
          customerName,
          details: [
            { label: "Nomor meter", value: customerNo },
            { label: "Tarif / Daya", value: power },
          ],
        },
      }
    }

    const period = currentPeriod()
    const amount = 50_000 + (hash % 4_000) * 100
    const details: { label: string; value: string }[] = [
      { label: type === "bpjs" ? "Nomor VA" : "ID pelanggan", value: customerNo },
      { label: "Periode", value: period },
    ]
    if (type === "pln-pascabayar") details.push({ label: "Tarif / Daya", value: power })
    if (type === "bpjs") details.push({ label: "Jumlah peserta", value: `${(hash % 4) + 1} orang` })

    return {
      ok: true,
      result: {
        type,
        customerNo,
        customerName,
        details,
        bill: { sku: `bill-${type}`, period, amount, adminFee: BILL_ADMIN_FEE },
      },
    }
  }

  async createTransaction({ refId, sku, customerNo }: CreateTransactionInput): Promise<Transaction> {
    await wait(300, 700)
    const existing = transactions.get(refId)
    if (existing) return existing

    const transaction = {
      refId,
      sku,
      customerNo,
      status: "processing" as const,
      updatedAt: new Date().toISOString(),
      createdAt: Date.now(),
    }
    transactions.set(refId, transaction)
    return transaction
  }

  async getStatus(refId: string): Promise<Transaction | null> {
    await wait(100, 300)
    const transaction = transactions.get(refId)
    if (!transaction) return null

    // Settles a few seconds after creation, so the "Diproses" state is visible.
    if (transaction.status === "processing" && Date.now() - transaction.createdAt > SETTLE_MS) {
      const failed = transaction.customerNo.endsWith("1111")
      transaction.status = failed ? "failed" : "success"
      transaction.updatedAt = new Date().toISOString()
      if (failed) {
        transaction.message = "Supplier menolak transaksi. Dana akan dikembalikan otomatis."
      } else {
        transaction.serialNumber = transaction.sku.startsWith("pln-")
          ? (String(hashOf(refId)).padEnd(20, "7").slice(0, 20).match(/.{4}/g) ?? []).join(" ")
          : `SN${hashOf(refId + transaction.customerNo)}`
      }
    }
    return transaction
  }
}
