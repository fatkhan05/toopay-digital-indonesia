import { expect, paidOrderViaApi, telkomselNumber, test } from "./helpers"

// Holds with and without Clerk keys: signed out, no admin address may show an order. Signing in needs a
// Clerk account, so it is not covered here.

test("admin tertutup tanpa login", async ({ page, request }) => {
  const id = await paidOrderViaApi(request, telkomselNumber("1111"))
  for (const path of ["/admin", "/admin/pesanan", `/admin/pesanan/${id}`]) {
    await page.goto(path)
    await expect(page.getByRole("heading", { level: 1, name: /Login admin belum diatur|Masuk ke admin Toopay/ })).toBeAttached()
    await expect(page.getByTestId("admin-orders")).toHaveCount(0)
    expect(await page.content()).not.toContain("Pulsa Telkomsel 10.000")
  }
})

test("halaman pembeli tidak memuat Clerk", async ({ page }) => {
  const clerkRequests: string[] = []
  page.on("request", (outgoing) => {
    if (/clerk/i.test(new URL(outgoing.url()).hostname)) clerkRequests.push(outgoing.url())
  })
  await page.goto("/")
  await page.waitForLoadState("load")
  expect(clerkRequests).toEqual([])
})
