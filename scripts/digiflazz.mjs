// Pure helpers for `npm run df:check`. No network and no env access here, so they can be unit-tested.

import { createHash } from "node:crypto"

export const DIGIFLAZZ_BASE_URL = "https://api.digiflazz.com/v1"

/**
 * Numbers from Digiflazz's Test Case page. df:check sends transactions to these and nothing else.
 * The page itself refuses automated reads, so they were taken from its search index entries
 * (bpjs, pdam and internet from the SIPAS variant). A wrong one shows up as a failed inquiry.
 */
export const TEST_TOPUP = { sku: "xld10", customerNo: "087800001230" }
export const TEST_BILLS = [
  { label: "PLN 1 tagihan", name: "pln", sku: "pln", customerNo: "530000000001" },
  { label: "PLN 2 tagihan", name: "pln-2-bills", sku: "pln", customerNo: "530000000002" },
  { label: "PLN gagal", name: "pln-failed", sku: "pln", customerNo: "530000000003" },
  { label: "BPJS Kesehatan", name: "bpjs", sku: "bpjs", customerNo: "8801234560001" },
  { label: "PDAM", name: "pdam", sku: "pdam", customerNo: "1013226" },
  { label: "Internet", name: "internet", sku: "internet", customerNo: "6391601001" },
  { label: "E-money tanpa nominal", name: "emoney", sku: "emoney", customerNo: "082100000001" },
  // `amount` is a guess: the search index does not show which field carries the top-up value.
  { label: "E-money dengan amount", name: "emoney-amount", sku: "emoney", customerNo: "082100000001", extra: { amount: 50000 } },
]
/** inquiry-pln has no documented test number; the postpaid one is used so no real customer is looked up. */
export const TEST_PLN_CUSTOMER = "530000000001"

const TEST_TARGETS = new Set([
  `${TEST_TOPUP.sku}|${TEST_TOPUP.customerNo}`,
  ...TEST_BILLS.map((bill) => `${bill.sku}|${bill.customerNo}`),
])
const TEST_NUMBERS = new Set([TEST_TOPUP.customerNo, TEST_PLN_CUSTOMER, ...TEST_BILLS.map((bill) => bill.customerNo)])

export function digiflazzSign(username, apiKey, suffix) {
  return createHash("md5").update(`${username}${apiKey}${suffix}`).digest("hex")
}

function assertTestTarget(sku, customerNo) {
  if (!TEST_TARGETS.has(`${sku}|${customerNo}`)) {
    throw new Error("df:check hanya boleh memakai produk dan nomor dari halaman Test Case Digiflazz.")
  }
}

/**
 * Builds the only requests this script can send. There is no `pay-pasca` builder, and both
 * transaction requests set `testing: true` last so no parameter can switch it off.
 */
export function buildRequest(kind, params, { username, apiKey }) {
  const signed = (suffix) => ({ username, sign: digiflazzSign(username, apiKey, suffix) })
  switch (kind) {
    case "deposit":
      return { path: "cek-saldo", body: { cmd: "deposit", ...signed("depo") } }
    case "price-list":
      if (params.cmd !== "prepaid" && params.cmd !== "pasca") throw new Error("cmd price-list harus prepaid atau pasca.")
      return { path: "price-list", body: { cmd: params.cmd, ...signed("pricelist") } }
    case "inquiry-pln":
      return { path: "inquiry-pln", body: { customer_no: params.customerNo, ...signed(params.customerNo) } }
    case "inquiry-bill":
      assertTestTarget(params.sku, params.customerNo)
      return {
        path: "transaction",
        body: {
          ...params.extra,
          commands: "inq-pasca",
          buyer_sku_code: params.sku,
          customer_no: params.customerNo,
          ref_id: params.refId,
          ...signed(params.refId),
          testing: true,
        },
      }
    case "test-topup":
      assertTestTarget(params.sku, params.customerNo)
      return {
        path: "transaction",
        body: {
          buyer_sku_code: params.sku,
          customer_no: params.customerNo,
          ref_id: params.refId,
          ...signed(params.refId),
          testing: true,
        },
      }
    default:
      throw new Error(`Panggilan "${kind}" tidak diizinkan di df:check.`)
  }
}

/** Environments where a real supplier call must never happen: tests, CI, Playwright and production. */
export function blockedRuntime(env) {
  if (env.NODE_ENV === "test") return "NODE_ENV=test"
  if (env.VITEST) return "Vitest"
  if (env.CI) return "CI"
  if (env.PLAYWRIGHT_TEST || env.TEST_WORKER_INDEX !== undefined) return "Playwright"
  if (env.NODE_ENV === "production" || env.VERCEL_ENV === "production" || env.DEPLOY_ENV === "production") return "production"
  return null
}

/** The response code sits in `data.rc`; price lists return an array there when they succeed. */
export function responseCode(json) {
  const data = json?.data
  return data && !Array.isArray(data) && data.rc !== undefined ? String(data.rc) : null
}

// ---------------------------------------------------------------------------------------------
// Sanitizing: fixtures keep the real shape (keys, types, catalogue data) but no account details,
// balances, customer names, SN/tokens or unknown customer numbers.

const PERSONAL_KEY = /^(name|customer_name|username|sign|seller_name|tele|wa)$|nama|alamat|address/i
const NUMBER_KEYS = new Set(["customer_no", "meter_no", "subscriber_id"])
const BALANCE_KEYS = new Set(["deposit", "buyer_last_saldo", "balance"])

function maskText(value) {
  return value.replace(/\d/g, "0").replace(/[a-z]/gi, "X")
}

function sanitizeValue(key, value) {
  if (value === null || typeof value === "object") return sanitize(value)
  if (value === "") return value
  if (BALANCE_KEYS.has(key)) return typeof value === "number" ? 0 : "0"
  if (PERSONAL_KEY.test(key)) return `[${key.toUpperCase()}]`
  if (NUMBER_KEYS.has(key)) return TEST_NUMBERS.has(String(value)) ? value : String(value).replace(/\d/g, "0")
  if (key === "ref_id") return "[REF_ID]"
  if (key === "sn") return maskText(String(value))
  if (key === "message") return String(value).replace(/\b\d{1,3}(\.\d{1,3}){3}\b/g, "[IP]")
  return value
}

/** Deep copy with account and customer data replaced. Arrays and nested objects keep their shape. */
export function sanitize(value) {
  if (Array.isArray(value)) return value.map((item) => sanitize(item))
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, sanitizeValue(key, item)]))
  return value
}

/** Last line of defence before writing a file: credentials echoed under any key are removed too. */
export function redactSecrets(text, secrets) {
  return secrets.filter(Boolean).reduce((out, secret) => out.replaceAll(secret, "[REDACTED]"), text)
}

// ---------------------------------------------------------------------------------------------
// Shape checks against the documentation.

const TRANSACTION_KEYS = ["ref_id", "customer_no", "buyer_sku_code", "message", "status", "rc", "sn", "buyer_last_saldo", "price"]

export const DOCUMENTED_KEYS = {
  deposit: ["deposit"],
  prepaid: [
    "product_name", "category", "brand", "type", "seller_name", "price", "buyer_sku_code", "buyer_product_status",
    "seller_product_status", "unlimited_stock", "stock", "multi", "start_cut_off", "end_cut_off", "desc",
  ],
  pasca: [
    "product_name", "category", "brand", "seller_name", "admin", "commission", "buyer_sku_code", "buyer_product_status",
    "seller_product_status", "desc",
  ],
  topup: [...TRANSACTION_KEYS, "tele", "wa"],
  bill: [
    "ref_id", "customer_no", "customer_name", "buyer_sku_code", "admin", "message", "status", "rc", "buyer_last_saldo", "price",
    "selling_price", "periode", "desc",
  ],
  inquiryPln: ["message", "status", "rc", "customer_no", "meter_no", "subscriber_id", "name", "segment_power"],
}

/** Keys seen in real items compared with the documented list. */
export function compareKeys(items, documented) {
  const seen = new Map()
  for (const item of items) {
    if (!item || typeof item !== "object") continue
    for (const key of Object.keys(item)) seen.set(key, (seen.get(key) ?? 0) + 1)
  }
  return {
    undocumented: [...seen.keys()].filter((key) => !documented.includes(key)).sort(),
    missing: documented.filter((key) => !seen.has(key)),
  }
}

/** Key paths and value types only, for printing a response without its content. */
export function shapeOf(value) {
  if (Array.isArray(value)) return value.length ? [shapeOf(value[0])] : []
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shapeOf(item)]))
  return value === null ? "null" : typeof value
}

function countBy(items, pick) {
  const counts = {}
  for (const item of items) {
    const key = String(pick(item) ?? "(kosong)")
    counts[key] = (counts[key] ?? 0) + 1
  }
  return Object.fromEntries(Object.entries(counts).sort(([, a], [, b]) => b - a))
}

const GAME = /game|voucher/i
const EMONEY = /e-?money|gopay|ovo|dana|shopee ?pay|linkaja/i

export function hasCutOff(item) {
  return item.start_cut_off !== item.end_cut_off
}

export function summarizePrepaid(items) {
  return {
    total: items.length,
    byCategory: countBy(items, (item) => item.category),
    byBrand: countBy(items, (item) => `${item.category} / ${item.brand}`),
    byType: countBy(items, (item) => item.type),
    buyerActive: items.filter((item) => item.buyer_product_status).length,
    sellerActive: items.filter((item) => item.seller_product_status).length,
    multiFalse: items.filter((item) => item.multi === false).length,
    withCutOff: items.filter(hasCutOff).length,
    limitedStock: items.filter((item) => item.unlimited_stock === false).length,
    limitedAndEmpty: items.filter((item) => item.unlimited_stock === false && Number(item.stock) <= 0).length,
    games: countBy(items.filter((item) => GAME.test(item.category)), (item) => item.brand),
    emoney: countBy(items.filter((item) => EMONEY.test(item.category)), (item) => item.brand),
  }
}

export function summarizePasca(items) {
  return {
    total: items.length,
    byCategory: countBy(items, (item) => item.category),
    byBrand: countBy(items, (item) => item.brand),
    buyerActive: items.filter((item) => item.buyer_product_status).length,
    sellerActive: items.filter((item) => item.seller_product_status).length,
    emoney: items.filter((item) => EMONEY.test(`${item.brand} ${item.product_name}`)).map((item) => item.product_name),
  }
}

/** Up to `perGroup` items per group: full catalogues are synced from the API, not stored in git. */
export function sampleBy(items, groupKey, perGroup = 2) {
  const taken = new Map()
  return items.filter((item) => {
    const key = String(groupKey(item))
    const count = taken.get(key) ?? 0
    taken.set(key, count + 1)
    return count < perGroup
  })
}
