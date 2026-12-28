import { expect, test as base, type APIRequestContext, type Locator, type Page } from "@playwright/test"

export { expect }

/**
 * Each test acts as its own client (x-forwarded-for), so rate limits (orders per IP, account checks)
 * count per test, the way they count per visitor in production, instead of across the whole run.
 */
export const test = base.extend({
  extraHTTPHeaders: async ({}, provide) => {
    await provide({ "x-forwarded-for": `10.${rand(255)}.${rand(255)}.${rand(254) + 1}` })
  },
})

function rand(max: number) {
  return Math.floor(Math.random() * (max + 1))
}

export const ORDER_URL = /\/checkout\/[0-9a-f-]{36}$/
export const PAYMENT_URL = /\/checkout\/[0-9a-f-]{36}\/bayar$/
export const STATUS_URL = /\/transaksi\/[0-9a-f-]{36}$/

// Navigations go through `next dev`, which is much slower than a production build under two workers.
export const NAVIGATION = { timeout: 30_000 }

const digits = (length: number) => Array.from({ length }, () => Math.floor(Math.random() * 10)).join("")

// Endings with a scripted mock result (README "Mode uji"). Random numbers must avoid them.
const SCENARIO_ENDING = /(0000|1111|2222|3333|4444|5555|9999)$/

/**
 * Random number with the given prefix and length, so parallel runs never share orders or rate-limit
 * buckets. Pass `ending` to pick a mock scenario, e.g. "1111" for a refund.
 */
export function testNumber(prefix: string, length: number, ending?: string): string {
  const body = prefix + digits(length - prefix.length)
  return ending ? body.slice(0, -ending.length) + ending : body.replace(SCENARIO_ENDING, "5678")
}

export const telkomselNumber = (ending?: string) => testNumber("0812", 12, ending)

/** 12-digit number that works as a PLN meter or a PLN postpaid customer ID. */
export const plnMeter = (ending?: string) => testNumber("5321", 12, ending)

/** The active widget panel. `:visible` skips the hidden copy of the previous page that Next keeps mounted. */
export function widget(page: Page) {
  return page.locator("[data-widget-active]:visible")
}

/**
 * Taps a check button until its request goes out. Forms ignore a tap made before hydration (ClientForm),
 * so a visitor on a slow phone taps again; product pages are often still hydrating in `next dev`.
 */
export async function tapUntilRequest(page: Page, button: Locator, apiPath: string) {
  await expect(async () => {
    const request = page.waitForRequest((candidate) => new URL(candidate.url()).pathname === apiPath, { timeout: 5_000 })
    await button.click()
    await request
  }).toPass({ timeout: 60_000 })
}

/** Presses Cek on the active customer-number form. */
export async function pressCheck(page: Page) {
  await tapUntilRequest(page, widget(page).getByRole("button", { name: "Cek", exact: true }), "/api/inquiry")
}

export async function buyFromWidget(page: Page, label = "Beli Sekarang") {
  await widget(page).getByRole("button", { name: label }).first().click()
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

/** Creates an order through the API and confirms it with QRIS, for tests that start at payment. */
export async function confirmedOrderViaApi(request: APIRequestContext, phone: string): Promise<string> {
  const created = await request.post("/api/orders", { data: { sku: "pulsa-telkomsel-10000", customerNo: phone } })
  expect(created.status()).toBe(201)
  const { order } = (await created.json()) as { order: { id: string; quote: { total: number } } }
  const confirmed = await request.post(`/api/orders/${order.id}/confirm`, {
    data: { paymentMethod: "qris", shownTotal: order.quote.total, idempotencyKey: crypto.randomUUID() },
  })
  expect(confirmed.status()).toBe(200)
  return order.id
}

/** Creates a paid pulsa order through the API, for tests that start after checkout. */
export async function paidOrderViaApi(request: APIRequestContext, phone: string): Promise<string> {
  const id = await confirmedOrderViaApi(request, phone)
  const paid = await request.post("/api/dev/simulate-payment", { data: { orderId: id, outcome: "berhasil" } })
  expect(paid.status()).toBe(200)
  return id
}
