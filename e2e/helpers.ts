import { expect, type APIRequestContext, type Page } from "@playwright/test"

export const ORDER_URL = /\/checkout\/[0-9a-f-]{36}$/
export const PAYMENT_URL = /\/checkout\/[0-9a-f-]{36}\/bayar$/
export const STATUS_URL = /\/transaksi\/[0-9a-f-]{36}$/

// Navigations go through `next dev`, which is much slower than a production build under two workers.
const NAVIGATION = { timeout: 30_000 }

const digits = (length: number) => Array.from({ length }, () => Math.floor(Math.random() * 10)).join("")

/**
 * Random Telkomsel number, so parallel runs never share orders or rate-limit buckets.
 * Mock rules: ending 1111 makes the supplier reject after payment.
 */
export function telkomselNumber(ending?: string): string {
  const body = `0812${digits(8)}`
  return ending ? body.slice(0, -ending.length) + ending : body.replace(/(0000|1111|9999)$/, "5678")
}

/** Random 12-digit PLN meter that the mock accepts (not ending 0000 or 9999). */
export function plnMeter(): string {
  return `5321${digits(4)}${String(1000 + Math.floor(Math.random() * 8000))}`
}

export function widget(page: Page) {
  return page.locator("[data-widget-active]")
}

export async function buyFromWidget(page: Page) {
  await widget(page).getByRole("button", { name: "Beli Sekarang" }).first().click()
  await expect(page).toHaveURL(ORDER_URL, NAVIGATION)
}

export async function startPulsaOrder(page: Page, phone: string) {
  await page.goto("/")
  await page.locator("#widget-pulsa-phone").fill(phone)
  await widget(page).locator('label:has(input[value="pulsa-telkomsel-10000"])').click()
  await expect(widget(page).getByText("Rp 10.700").first()).toBeVisible()
  await buyFromWidget(page)
}

/** Radios are visually hidden behind their card label, so pick them the way a person does: click the label. */
export async function chooseRadio(page: Page, name: string) {
  await page.locator("label").filter({ has: page.getByRole("radio", { name, exact: true }) }).click()
  await expect(page.getByRole("radio", { name, exact: true })).toBeChecked()
}

export async function payWith(page: Page, method: string) {
  await chooseRadio(page, method)
  await page.getByRole("button", { name: /^Bayar Rp/ }).click()
  await expect(page).toHaveURL(PAYMENT_URL, NAVIGATION)
}

export async function simulate(page: Page, outcome: "berhasil" | "gagal" | "kedaluwarsa") {
  await page.getByRole("button", { name: `Simulasikan ${outcome}` }).click()
  await expect(page).toHaveURL(STATUS_URL, NAVIGATION)
}

export function orderIdFrom(page: Page): string {
  const match = page.url().match(/[0-9a-f-]{36}/)
  if (!match) throw new Error(`No order ID in ${page.url()}`)
  return match[0]
}

/** Creates a paid pulsa order through the API, for tests that start after checkout. */
export async function paidOrderViaApi(request: APIRequestContext, phone: string): Promise<string> {
  const created = await request.post("/api/orders", { data: { sku: "pulsa-telkomsel-10000", customerNo: phone } })
  expect(created.status()).toBe(201)
  const { order } = (await created.json()) as { order: { id: string; quote: { total: number } } }
  const confirmed = await request.post(`/api/orders/${order.id}/confirm`, {
    data: { paymentMethod: "qris", shownTotal: order.quote.total, idempotencyKey: crypto.randomUUID() },
  })
  expect(confirmed.status()).toBe(200)
  const paid = await request.post("/api/dev/simulate-payment", { data: { orderId: order.id, outcome: "berhasil" } })
  expect(paid.status()).toBe(200)
  return order.id
}
