import { expect, test } from "@playwright/test"
import { plnMeter, telkomselNumber, widget } from "./helpers"

// Behaviour that Phase 2.5 moved to native elements or lazy chunks.

test("FAQ answers open without JavaScript state, one at a time", async ({ page }) => {
  await page.goto("/")
  const items = page.locator("#faq details")
  const first = items.nth(0)
  const second = items.nth(1)

  await first.locator("summary").click()
  await expect(first).toHaveAttribute("open", "")
  await second.locator("summary").click()
  await expect(second).toHaveAttribute("open", "")
  await expect(first).not.toHaveAttribute("open")
})

test("lazy widget tabs load on first use and keep what was typed", async ({ page }) => {
  await page.goto("/")
  const phone = telkomselNumber()
  await page.locator("#widget-pulsa-phone").fill(phone)

  await page.getByRole("tab", { name: "PLN" }).click()
  const meter = page.locator("#widget-pln-prabayar-customer")
  await expect(meter).toBeVisible()
  await meter.fill(plnMeter())

  await page.getByRole("tab", { name: "Pulsa" }).click()
  await expect(page.locator("#widget-pulsa-phone")).toHaveValue(phone)
  await expect(widget(page).getByText("Telkomsel").first()).toBeVisible()
})

test("mobile menu loads on tap and returns focus to its button", async ({ page, isMobile }) => {
  test.skip(!isMobile, "The menu button only shows on small screens")
  await page.goto("/")
  const button = page.getByRole("button", { name: "Buka menu" })
  await button.click()
  const menu = page.getByRole("dialog", { name: "Menu" })
  await expect(menu).toBeVisible()
  // The open dialog hides the rest of the page from assistive tech, so look the button up by attribute here.
  await expect(page.locator('button[aria-label="Buka menu"]')).toHaveAttribute("aria-expanded", "true")

  await page.keyboard.press("Escape")
  await expect(menu).toBeHidden()
  await expect(button).toBeFocused()
})

test("copying the promo code shows a toast loaded on demand", async ({ page, context }) => {
  // The promo banner renders in development only while promosEnabled is false.
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/")
  await page.getByRole("button", { name: "Salin kode" }).click()
  await expect(page.getByText(/Berhasil disalin|Kode belum tersalin/)).toBeVisible()
})
