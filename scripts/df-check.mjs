// `npm run df:check`: checks the real Digiflazz API with the DEVELOPMENT key only.
// Reads the balance, price lists, inquiries on Digiflazz's own test numbers, and sends one test topup
// (`testing: true`). Compares the balance before and after that topup. Credentials are never printed.
//
// Options:
//   --no-fixtures   print the report only

import { randomBytes } from "node:crypto"
import { mkdir, writeFile } from "node:fs/promises"
import path from "node:path"
import { setTimeout as sleep } from "node:timers/promises"
import nextEnv from "@next/env"
import {
  DIGIFLAZZ_BASE_URL,
  DOCUMENTED_KEYS,
  TEST_BILLS,
  TEST_PLN_CUSTOMER,
  TEST_TOPUP,
  blockedRuntime,
  buildRequest,
  compareKeys,
  redactSecrets,
  responseCode,
  sampleBy,
  sanitize,
  shapeOf,
  summarizePasca,
  summarizePrepaid,
} from "./digiflazz.mjs"

const root = process.cwd()
const FIXTURES = path.join(root, "lib/ppob/digiflazz/__fixtures__")
const writeFixtures = !process.argv.includes("--no-fixtures")
// Digiflazz allows one status check per transaction per minute.
const STATUS_WAIT_MS = 65_000

nextEnv.loadEnvConfig(root, true, { info() {}, error() {} })

function stop(message) {
  console.error(message)
  process.exit(1)
}

const blocked = blockedRuntime(process.env)
if (blocked) stop(`df:check tidak dijalankan di ${blocked}: test dan CI selalu memakai fixture.`)

const username = process.env.DIGIFLAZZ_USERNAME
const apiKey = process.env.DIGIFLAZZ_DEV_KEY
if (!username || !apiKey) {
  stop("DIGIFLAZZ_USERNAME dan DIGIFLAZZ_DEV_KEY belum terbaca. Isi di .env.local dengan format NAMA=nilai (pakai =, bukan :), simpan, lalu jalankan lagi.")
}
if (apiKey === process.env.DIGIFLAZZ_PROD_KEY) stop("DIGIFLAZZ_DEV_KEY sama dengan DIGIFLAZZ_PROD_KEY. df:check hanya boleh memakai key development.")

const secrets = [apiKey, process.env.DIGIFLAZZ_PROD_KEY, process.env.DIGIFLAZZ_WEBHOOK_SECRET, username]
const report = { checkedAt: new Date().toISOString(), calls: {} }

async function save(name, data) {
  if (!writeFixtures) return
  await mkdir(FIXTURES, { recursive: true })
  await writeFile(path.join(FIXTURES, name), `${redactSecrets(JSON.stringify(data, null, 2), secrets)}\n`)
}

/** One POST. The request body is never logged: it holds the username and sign. */
async function call(label, kind, params = {}) {
  const request = buildRequest(kind, params, { username, apiKey })
  const started = Date.now()
  const result = { httpStatus: 0, json: null, note: "" }
  try {
    const response = await fetch(`${DIGIFLAZZ_BASE_URL}/${request.path}`, {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(request.body),
      signal: AbortSignal.timeout(40_000),
    })
    result.httpStatus = response.status
    const text = await response.text()
    try {
      result.json = JSON.parse(text)
    } catch {
      result.note = `bukan JSON: ${text.slice(0, 200)}`
    }
  } catch (error) {
    result.note = error.name === "TimeoutError" ? "timeout 40 detik" : error.message
  }

  const data = result.json?.data
  const rc = responseCode(result.json)
  const details = [`HTTP ${result.httpStatus}`, `${Date.now() - started} ms`]
  if (rc) details.push(`rc ${rc}`)
  if (data?.status) details.push(`status ${data.status}`)
  if (data?.message) details.push(`pesan "${data.message}"`)
  if (result.note) details.push(result.note)
  console.log(redactSecrets(`\n▸ ${label}: ${details.join(", ")}`, secrets))
  report.calls[label] = sanitize({ httpStatus: result.httpStatus, rc, status: data?.status, message: data?.message })

  if (rc === "45") {
    await save("summary.json", report)
    stop("\nrc 45: IP mesin ini belum di-whitelist untuk mode development di Digiflazz. Pemeriksaan dihentikan.")
  }
  return { ...result, rc, data }
}

function printKeys(label, items, documented) {
  const keys = compareKeys(items, documented)
  report.calls[label].keys = keys
  console.log(`  di luar dokumentasi: ${keys.undocumented.join(", ") || "-"}; tidak muncul: ${keys.missing.join(", ") || "-"}`)
}

const rupiah = (value) => `Rp ${Number(value).toLocaleString("id-ID")}`
const refId = () => `TPYCHK${Date.now().toString(36)}${randomBytes(4).toString("hex")}`.toUpperCase()

// 1. Balance. Everything after this needs a working key, so a failure here ends the run.
const before = await call("cek-saldo", "deposit")
if (typeof before.data?.deposit !== "number") {
  await save("summary.json", report)
  stop("\ncek-saldo gagal. Kemungkinan key atau username salah (rc 41/42). Pemeriksaan lain dihentikan.")
}
console.log(`  saldo: ${rupiah(before.data.deposit)}`)
printKeys("cek-saldo", [before.data], DOCUMENTED_KEYS.deposit)
await save("deposit.json", sanitize(before.json))

// 2. One test topup, with the balance read right after it. It goes first so the minute Digiflazz
// requires before a status check is spent on the other calls instead of waiting.
const topupParams = { ...TEST_TOPUP, refId: refId() }
const topupSentAt = Date.now()
const topup = await call("topup testing", "test-topup", topupParams)
if (topup.data) {
  printKeys("topup testing", [topup.data], DOCUMENTED_KEYS.topup)
  await save("topup-testing.json", sanitize(topup.json))
}
const afterTopup = await call("cek-saldo setelah topup", "deposit")

// 3. Price lists. rc 83 means the five-minute limit was hit; the rest of the run is still useful.
for (const [cmd, summarize, groupKey] of [
  ["prepaid", summarizePrepaid, (item) => `${item.category}|${item.brand}|${item.type}`],
  ["pasca", summarizePasca, (item) => item.brand],
]) {
  const label = `price-list ${cmd}`
  const list = await call(label, "price-list", { cmd })
  if (!Array.isArray(list.data)) {
    if (list.rc === "83") console.log("  Batas price-list tercapai. Jalankan lagi setelah 5 menit.")
    continue
  }
  printKeys(label, list.data, DOCUMENTED_KEYS[cmd])
  report[cmd] = summarize(list.data)
  console.log(JSON.stringify(report[cmd], null, 2).replace(/^/gm, "  "))
  await save(`price-list-${cmd}.sample.json`, sanitize({ ...list.json, data: sampleBy(list.data, groupKey, cmd === "prepaid" ? 1 : 2) }))
}

// 4. PLN prepaid customer lookup.
const pln = await call("inquiry-pln", "inquiry-pln", { customerNo: TEST_PLN_CUSTOMER })
if (pln.data) {
  printKeys("inquiry-pln", [pln.data], DOCUMENTED_KEYS.inquiryPln)
  console.log(`  nama pelanggan: ${pln.data.name ? "ada" : "tidak ada"}`)
  await save("inquiry-pln.json", sanitize(pln.json))
}

// 5. Bill inquiries on test numbers.
for (const bill of TEST_BILLS) {
  const label = `inq-pasca ${bill.label}`
  const inquiry = await call(label, "inquiry-bill", { ...bill, refId: refId() })
  if (!inquiry.data) continue
  printKeys(label, [inquiry.data], DOCUMENTED_KEYS.bill)
  const { customer_name: customerName, price, selling_price: sellingPrice, admin, desc } = inquiry.data
  console.log(`  nama akun: ${customerName ? "ada" : "tidak ada"}; price ${price}, selling_price ${sellingPrice}, admin ${admin}`)
  if (desc) console.log(`  bentuk desc: ${JSON.stringify(shapeOf(desc))}`)
  if (Array.isArray(desc?.detail)) console.log(`  lembar_tagihan: ${desc.lembar_tagihan}; isi detail: ${desc.detail.length}`)
  await save(`inq-pasca-${bill.name}.json`, sanitize(inquiry.json))
}

// 6. Status check: the same request with the same ref_id.
const afterInquiries = await call("cek-saldo setelah inquiry", "deposit")
const wait = topupSentAt + STATUS_WAIT_MS - Date.now()
if (wait > 0) {
  console.log(`\nMenunggu ${Math.ceil(wait / 1000)} detik sebelum cek status (batas 1x per menit)...`)
  await sleep(wait)
}
const status = await call("cek status topup", "test-topup", topupParams)
if (status.data) await save("topup-testing-status.json", sanitize(status.json))
const afterStatus = await call("cek-saldo setelah cek status", "deposit")

const balances = [before, afterTopup, afterInquiries, afterStatus].map((item) => item.data?.deposit)
if (balances.every((value) => typeof value === "number")) {
  const [start, postTopup, postInquiries, end] = balances
  report.balanceChange = { topup: postTopup - start, inquiries: postInquiries - postTopup, statusCheck: end - postInquiries }
  const { topup: topupChange, inquiries, statusCheck } = report.balanceChange
  console.log(`\nPerubahan saldo: topup testing ${rupiah(topupChange)}, inquiry ${rupiah(inquiries)}, cek status ${rupiah(statusCheck)}`)
} else {
  report.balanceChange = null
  console.log("\nPerubahan saldo TIDAK bisa dipastikan: salah satu cek-saldo gagal.")
}

await save("summary.json", report)
console.log(writeFixtures ? `\nFixture tersanitasi ditulis ke ${path.relative(root, FIXTURES)}` : "\nFixture tidak ditulis (--no-fixtures).")
