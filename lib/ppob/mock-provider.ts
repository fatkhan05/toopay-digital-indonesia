import "server-only"

import { formatPhone } from "@/lib/format"
import { OPERATORS } from "@/lib/operators"
import { computeBill, billingPeriods, type BillRule } from "./bill-calc"
import { GAMES, billSku, getBiller, getGame, zoneLabel, type GameId } from "./catalog"
import {
  WALLETS,
  type AccountCheckOutcome,
  type AccountCheckRequest,
  type BillFee,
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
// Test numbers (see README "Nomor uji"), by the last four digits of the customer number:
// - 0000: not found (meter, bill, e-wallet account, game ID)
// - 9999: biller or supplier outage
// - 1111: the supplier rejects the transaction after payment, which triggers a refund
// - 2222: the bill is already paid
// - 3333: the bill has not been issued yet
// - 4444: three months in arrears (PLN postpaid and PDAM add a late fee)
// - 5555: the supplier never finishes, so the order stays DIPROSES

const PULSA_NOMINALS = [5_000, 10_000, 20_000, 25_000, 50_000, 100_000]
const DATA_PACKAGES = [
  { gb: 1, days: 1, price: 5_500 },
  { gb: 3, days: 7, price: 16_000 },
  { gb: 8, days: 30, price: 45_000 },
  { gb: 15, days: 30, price: 68_000 },
  { gb: 30, days: 30, price: 99_000 },
  { gb: 50, days: 30, price: 135_000 },
]
const PLN_NOMINALS = [20_000, 50_000, 100_000, 200_000, 500_000, 1_000_000]
const EWALLET_NOMINALS = [20_000, 50_000, 100_000, 200_000, 500_000]
const GAME_ITEMS: Record<GameId, { amount: number; price: number }[]> = {
  mlbb: [
    { amount: 86, price: 24_500 },
    { amount: 172, price: 48_500 },
    { amount: 257, price: 72_500 },
    { amount: 344, price: 97_000 },
    { amount: 514, price: 145_000 },
    { amount: 706, price: 199_000 },
  ],
  freefire: [
    { amount: 70, price: 10_000 },
    { amount: 140, price: 20_000 },
    { amount: 355, price: 50_000 },
    { amount: 720, price: 100_000 },
  ],
  genshin: [
    { amount: 60, price: 16_000 },
    { amount: 330, price: 79_000 },
    { amount: 1_090, price: 249_000 },
    { amount: 2_240, price: 479_000 },
  ],
}
const PLN_ADMIN_FEE = 2_500
const EWALLET_ADMIN_FEE = 1_000
const SETTLE_MS = 3_000

const BILL_RULES_MOCK: Record<Exclude<BillType, "pln-prabayar">, BillRule> = {
  "pln-pascabayar": { adminFee: 2_500, per: "month", penaltyPerOverdueMonth: 5_000 },
  pdam: { adminFee: 2_500, per: "month", penaltyPerOverdueMonth: 10_000 },
  bpjs: { adminFee: 2_500, per: "payment", penaltyPerOverdueMonth: 0 },
  internet: { adminFee: 2_500, per: "payment", penaltyPerOverdueMonth: 0 },
}

const BPJS_CLASSES = [
  { label: "Kelas 1", premium: 150_000 },
  { label: "Kelas 2", premium: 100_000 },
  { label: "Kelas 3", premium: 35_000 },
]
const INTERNET_SPEEDS = [20, 30, 50, 100, 150]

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

  OPERATORS.forEach((operator, index) => {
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
    // Operators price their packages differently; the mock varies them a little so the lists are not identical.
    const markup = (index % 3) * 1_000
    for (const pack of DATA_PACKAGES) {
      products.push({
        sku: `data-${operator.id}-${pack.gb}gb`,
        category: "data",
        operatorId: operator.id,
        name: `${pack.gb} GB`,
        description: `Masa aktif ${pack.days} hari`,
        nominal: pack.price + markup,
        price: pack.price + markup,
        adminFee: 0,
      })
    }
  })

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

  for (const game of GAMES) {
    for (const item of GAME_ITEMS[game.id]) {
      products.push({
        sku: `game-${game.id}-${item.amount}`,
        category: "game",
        gameId: game.id,
        name: `${numberFormat.format(item.amount)} ${game.currency}`,
        description: game.name,
        nominal: item.price,
        price: item.price,
        adminFee: 0,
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

const last4 = (value: string) => value.slice(-4)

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
        (!filter.gameId || product.gameId === filter.gameId) &&
        (!filter.skus || filter.skus.includes(product.sku))
    )
  }

  async getBillFee(type: Exclude<BillType, "pln-prabayar">): Promise<BillFee> {
    const rule = BILL_RULES_MOCK[type]
    return { adminFee: rule.adminFee, per: rule.per }
  }

  async inquiry({ type, customerNo, billerId, months = 1 }: InquiryRequest): Promise<InquiryOutcome> {
    await wait(600, 1200)

    const biller = getBiller(type, billerId)
    const billerName = biller?.name ?? BILL_LABELS[type]

    if (customerNo.endsWith("0000")) {
      return {
        ok: false,
        code: "not_found",
        message:
          type === "bpjs"
            ? "Nomor VA tidak ditemukan. Periksa lagi 16 digit di kartu atau aplikasi Mobile JKN."
            : "Nomor pelanggan tidak ditemukan. Periksa lagi angkanya di tagihan atau meteran Anda.",
      }
    }
    if (customerNo.endsWith("9999")) {
      return { ok: false, code: "unavailable", message: `Layanan ${billerName} sedang gangguan dari pihak biller. Coba lagi beberapa menit lagi.` }
    }
    if (type !== "pln-prabayar" && customerNo.endsWith("2222")) {
      return { ok: false, code: "already_paid", message: "Tidak ada tagihan yang perlu dibayar sekarang. Tagihan berikutnya bisa dicek setelah terbit bulan depan." }
    }
    if (type !== "pln-prabayar" && customerNo.endsWith("3333")) {
      return { ok: false, code: "not_issued", message: `${billerName} belum menerbitkan tagihan bulan ini. Coba cek lagi beberapa hari lagi.` }
    }

    const hash = hashOf(customerNo)
    const customerName = `${type === "bpjs" ? "PESERTA" : "PELANGGAN"} UJI ${last4(customerNo)}`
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

    const now = new Date()
    const sku = billSku({ type, billerId, months })
    const rule = BILL_RULES_MOCK[type]

    if (type === "bpjs") {
      const plan = BPJS_CLASSES[hash % BPJS_CLASSES.length]
      const members = (hash % 4) + 1
      const periods = billingPeriods(now, months, "ahead")
      const bill = computeBill(sku, periods.map((period) => ({ period, amount: plan.premium * members, overdue: false })), rule)
      return {
        ok: true,
        result: {
          type,
          customerNo,
          customerName,
          details: [
            { label: "Nomor VA", value: customerNo },
            { label: "Kelas", value: plan.label },
            { label: "Jumlah anggota", value: `${members} orang` },
            { label: "Bulan dibayar", value: `${months} bulan (${bill.period})` },
          ],
          bill,
        },
      }
    }

    const monthCount = customerNo.endsWith("4444") ? 3 : 1
    const periods = billingPeriods(now, monthCount, "past")
    const base = type === "internet" ? 250_000 + (hash % INTERNET_SPEEDS.length) * 50_000 : type === "pdam" ? 40_000 : 50_000
    const spread = type === "internet" ? 0 : type === "pdam" ? 1_500 : 4_000
    const bill = computeBill(
      sku,
      periods.map((period, index) => ({
        period,
        amount: base + (spread ? ((hash + index * 7_919) % spread) * 100 : 0),
        overdue: index < periods.length - 1,
      })),
      rule
    )

    const details: { label: string; value: string }[] = []
    if (type === "pln-pascabayar") {
      details.push({ label: "ID pelanggan", value: customerNo }, { label: "Tarif / Daya", value: power })
    } else if (type === "pdam") {
      details.push({ label: "Wilayah", value: billerName }, { label: "Nomor pelanggan", value: customerNo })
      details.push({ label: "Pemakaian bulan terakhir", value: `${10 + (hash % 25)} m³` })
    } else {
      details.push({ label: "Provider", value: billerName }, { label: "Nomor pelanggan", value: customerNo })
      details.push({ label: "Paket", value: `Internet ${INTERNET_SPEEDS[hash % INTERNET_SPEEDS.length]} Mbps` })
    }
    details.push({ label: "Periode", value: bill.period }, { label: "Jumlah bulan", value: `${monthCount} bulan` })

    return { ok: true, result: { type, customerNo, customerName, details, bill } }
  }

  async checkAccount(request: AccountCheckRequest): Promise<AccountCheckOutcome> {
    await wait(400, 900)
    const id = request.kind === "ewallet" ? request.customerNo : request.userId

    if (request.kind === "ewallet") {
      const wallet = WALLETS.find((item) => item.id === request.walletId)?.name ?? "e-wallet"
      if (id.endsWith("0000")) return { ok: false, code: "not_found", message: `Nomor ini belum terdaftar di ${wallet}. Periksa lagi nomornya.` }
      if (id.endsWith("9999")) return { ok: false, code: "unavailable", message: `Pengecekan akun ${wallet} sedang gangguan. Coba lagi beberapa menit lagi.` }
      return {
        ok: true,
        name: `PENGGUNA UJI ${last4(id)}`,
        details: [
          { label: "E-wallet", value: wallet },
          { label: "Nomor akun", value: formatPhone(id) },
        ],
      }
    }

    const game = getGame(request.gameId)
    if (!game) return { ok: false, code: "not_found", message: "Game tidak dikenali." }
    const idLabel = game.zone ? `${game.userId.label} dan ${game.zone.label}` : game.userId.label
    if (id.endsWith("0000")) return { ok: false, code: "not_found", message: `Akun tidak ditemukan di ${game.name}. Periksa lagi ${idLabel}.` }
    if (id.endsWith("9999")) return { ok: false, code: "unavailable", message: `Pengecekan akun ${game.name} sedang gangguan. Coba lagi beberapa menit lagi.` }
    const details = [{ label: game.userId.label, value: id }]
    const zone = zoneLabel(game, request.zoneId)
    if (game.zone && zone) details.push({ label: game.zone.label, value: zone })
    return { ok: true, name: `PEMAIN UJI ${last4(id)}`, details }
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

    // Settles a few seconds after creation, so the "Diproses" state is visible. 5555 never settles.
    const stuck = transaction.customerNo.endsWith("5555")
    if (transaction.status === "processing" && !stuck && Date.now() - transaction.createdAt > SETTLE_MS) {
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
