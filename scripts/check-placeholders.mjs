#!/usr/bin/env node
// Scans the HTML of a production build for placeholders that must not reach real buyers.
//
//   npm run check:placeholders              report only (exit 0)
//   npm run check:placeholders -- --strict  exit 1 on any finding or page that failed to load (CI, launch)
//   npm run check:placeholders -- --url http://localhost:3100   scan a server that is already running
//
// Without --url it starts `next start` on a free port from the existing .next build, scans, then stops it.
// Parts hidden by a config flag (promosEnabled, newsletterEnabled, isDevelopment) are not rendered in
// production, so they never appear in this HTML and are not counted.

import { spawn } from "node:child_process"
import { randomUUID } from "node:crypto"
import { existsSync, readFileSync } from "node:fs"
import { createServer } from "node:net"
import path from "node:path"
import { findPlaceholders, groupFindings, planRoutes, streamedRedirect } from "./placeholders.mjs"

const root = process.cwd()
const args = process.argv.slice(2)
const strict = args.includes("--strict")
const urlFlag = args.indexOf("--url")
let baseUrl = urlFlag >= 0 ? args[urlFlag + 1]?.replace(/\/$/, "") : undefined

function readManifest(name) {
  return JSON.parse(readFileSync(path.join(root, ".next", name), "utf8"))
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.unref()
    server.on("error", reject)
    server.listen(0, () => {
      const { port } = server.address()
      server.close(() => resolve(port))
    })
  })
}

async function waitForServer(url, child) {
  const deadline = Date.now() + 60_000
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`next start berhenti dengan kode ${child.exitCode}`)
    try {
      const response = await fetch(url, { redirect: "manual" })
      if (response.status < 500) return
    } catch {
      // Not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 300))
  }
  throw new Error("next start tidak siap dalam 60 detik")
}

async function startServer() {
  if (!existsSync(path.join(root, ".next", "BUILD_ID"))) {
    console.error("Belum ada build produksi. Jalankan `npm run build` dulu, atau beri --url ke server yang sedang berjalan.")
    process.exit(2)
  }
  const port = await freePort()
  const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next")
  const child = spawn(process.execPath, [nextBin, "start", "-p", String(port)], {
    cwd: root,
    env: { ...process.env, NODE_ENV: "production" },
    stdio: ["ignore", "ignore", "inherit"],
  })
  const url = `http://localhost:${port}`
  await waitForServer(url, child)
  return { url, stop: () => child.kill() }
}

async function postJson(url, body) {
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data?.order) throw new Error(`${url} → ${response.status} ${data?.error ?? ""}`.trim())
  return data.order
}

/**
 * Order pages need a real order ID, so the scan creates mock orders through the public API.
 * The /transaksi page shows only after payment, which production cannot simulate: it is reported, not scanned.
 */
async function orderSamples(base) {
  // Unknown product slugs must be a real 404 from the first request (proxy.ts), not a 200 shell.
  const samples = { "/produk/[slug]": [{ path: "/produk/tidak-ada", expectStatus: 404, note: "slug tidak dikenal" }] }
  const notes = []
  try {
    const pulsa = await postJson(`${base}/api/orders`, { sku: "pulsa-telkomsel-10000", customerNo: "081234567890" })
    const pln = await postJson(`${base}/api/orders`, { sku: "pln-50000", customerNo: "12345678901" })
    const paying = await postJson(`${base}/api/orders`, { sku: "pulsa-telkomsel-10000", customerNo: "081234567890" })
    await postJson(`${base}/api/orders/${paying.id}/confirm`, {
      paymentMethod: "qris",
      shownTotal: paying.quote.total,
      idempotencyKey: randomUUID(),
    })
    samples["/checkout/[orderId]"] = [
      { path: `/checkout/${pulsa.id}`, expectStatus: 200, note: "pulsa, belum bayar" },
      { path: `/checkout/${pln.id}`, expectStatus: 200, note: "PLN, belum bayar" },
    ]
    samples["/checkout/[orderId]/bayar"] = [{ path: `/checkout/${paying.id}/bayar`, expectStatus: 200, note: "QRIS" }]
    // Redirects to the payment page until the order is paid; the report says so instead of scanning it.
    samples["/transaksi/[orderId]"] = [{ path: `/transaksi/${paying.id}`, expectStatus: 200, note: "butuh pesanan yang sudah dibayar" }]
  } catch (error) {
    notes.push(`Pesanan contoh gagal dibuat (${error.message}). Halaman pesanan tidak dipindai.`)
  }
  return { samples, notes }
}

async function scan(base, target) {
  const response = await fetch(`${base}${target.path}`, { redirect: "manual" })
  if (response.status >= 300 && response.status < 400) {
    return { ...target, status: response.status, redirect: response.headers.get("location") }
  }
  const html = await response.text()
  const redirect = streamedRedirect(html)
  if (redirect) return { ...target, status: response.status, redirect }
  if (response.status !== target.expectStatus) return { ...target, status: response.status, error: `status ${response.status}` }
  return { ...target, status: response.status, findings: findPlaceholders(html) }
}

async function main() {
  const server = baseUrl ? null : await startServer()
  const base = baseUrl ?? server.url
  try {
    const appRoutes = Object.values(readManifest("app-path-routes-manifest.json"))
    const prerendered = Object.keys(readManifest("prerender-manifest.json").routes)
    const { samples, notes } = await orderSamples(base)
    const { urls, skipped } = planRoutes(appRoutes, prerendered, samples)

    const pages = []
    for (const target of urls) pages.push(await scan(base, target))

    const { common, pages: grouped } = groupFindings(pages)
    const total = pages.reduce((sum, page) => sum + (page.findings?.length ?? 0), 0)
    const failed = pages.filter((page) => page.error)

    console.log(`\nCek placeholder: ${base} (${pages.length} halaman)\n`)
    if (common.length > 0) {
      console.log("Di semua halaman (header/footer):")
      for (const label of common) console.log(`  ${label}`)
      console.log("")
    }
    for (const page of pages) {
      const note = page.note ? ` (${page.note})` : ""
      if (page.error) console.log(`✗ ${page.path}${note}: gagal dimuat, ${page.error}`)
      else if (page.redirect) console.log(`→ ${page.path}${note}: dialihkan ke ${page.redirect}, tidak dipindai`)
      else {
        const labels = grouped.find((entry) => entry.path === page.path)?.labels ?? []
        console.log(`${labels.length ? "•" : "✓"} ${page.path}${note}${labels.length ? "" : ": bersih selain header/footer"}`)
        for (const [label, count] of labels) {
          const example = page.findings.find((finding) => finding.label === label)?.context
          console.log(`    ${label}${count > 1 ? ` ×${count}` : ""}${example ? `\n      "${example.slice(0, 140)}"` : ""}`)
        }
      }
    }
    for (const entry of skipped) console.log(`- ${entry.route}: ${entry.reason}, tidak dipindai`)
    for (const note of notes) console.log(`! ${note}`)

    console.log(`\n${total} temuan di ${pages.filter((page) => page.findings?.length).length} halaman.${failed.length ? ` ${failed.length} halaman gagal dimuat.` : ""}`)
    if (strict && (total > 0 || failed.length > 0 || notes.length > 0)) {
      console.log("Mode --strict: gagal. Ganti placeholder di atas sebelum launch.")
      process.exitCode = 1
    } else if (!strict && total > 0) {
      console.log("Mode laporan: tidak menggagalkan build. Pakai --strict untuk CI/launch.")
    }
  } finally {
    server?.stop()
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(2)
})
