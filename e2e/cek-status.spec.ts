import { expect, test } from "@playwright/test"
import { chooseRadio, paidOrderViaApi, telkomselNumber } from "./helpers"

test.describe("cek status", () => {
  test("dengan nomor pesanan lengkap: tampil status dan tautan struk", async ({ page, request }) => {
    const phone = telkomselNumber()
    const id = await paidOrderViaApi(request, phone)

    await page.goto("/cek-status")
    await page.locator("#lookup-order-id").fill(id.toUpperCase())
    await page.getByRole("button", { name: "Cek status" }).click()

    const result = page.getByRole("list", { name: "Hasil pencarian" })
    await expect(result.getByText("Pulsa Telkomsel 10.000")).toBeVisible()
    await expect(result.getByText(`${phone.slice(0, 4)}****${phone.slice(-4)}`)).toBeVisible()
    await result.getByRole("link", { name: "Lihat detail & struk" }).click()
    await expect(page).toHaveURL(`/transaksi/${id}`)
  })

  test("dengan nomor HP + 4 karakter: nomor disamarkan, tanpa token dan tanpa ID lengkap", async ({ page, request }) => {
    const phone = telkomselNumber()
    const id = await paidOrderViaApi(request, phone)

    await page.goto("/cek-status")
    await chooseRadio(page, "Nomor HP")
    await page.locator("#lookup-phone").fill(phone)
    await page.locator("#lookup-suffix").fill(id.slice(-4))
    await page.getByRole("button", { name: "Cek status" }).click()

    const result = page.getByRole("list", { name: "Hasil pencarian" })
    await expect(result.getByText(`${phone.slice(0, 4)}****${phone.slice(-4)}`)).toBeVisible()
    await expect(result.getByRole("link")).toHaveCount(0)
    const text = (await result.textContent()) ?? ""
    expect(text).not.toContain(id)
    expect(text).not.toContain(phone)
    expect(text).not.toMatch(/SN\d+/)
  })

  test("nomor yang tidak cocok: pesan tidak ditemukan", async ({ page }) => {
    await page.goto("/cek-status")
    await chooseRadio(page, "Nomor HP")
    await page.locator("#lookup-phone").fill(telkomselNumber())
    await page.locator("#lookup-suffix").fill("zz")
    await page.getByRole("button", { name: "Cek status" }).click()
    await expect(page.getByText("Isi 4 karakter terakhir nomor pesanan, contoh: 3f9a.")).toBeVisible()

    await page.locator("#lookup-suffix").fill("ffff")
    await page.getByRole("button", { name: "Cek status" }).click()
    await expect(page.getByText("Pesanan tidak ditemukan")).toBeVisible()
  })
})
