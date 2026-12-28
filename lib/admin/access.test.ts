import { describe, expect, it } from "vitest"
import { adminEmails, allowedAdminEmail, isClerkConfigured } from "./access"

const user = (emailAddress: string, status = "verified") => ({ primaryEmailAddress: { emailAddress, verification: { status } } })
const env = { ADMIN_EMAILS: " Satu@toopay.test, dua@toopay.test ,," }

describe("allowedAdminEmail", () => {
  it("lets a verified, listed email in, whatever its case", () => {
    expect(allowedAdminEmail(user("SATU@toopay.test"), env)).toBe("satu@toopay.test")
    expect(allowedAdminEmail(user("dua@toopay.test"), env)).toBe("dua@toopay.test")
  })

  it("refuses a signed-in account that is not on the list", () => {
    expect(allowedAdminEmail(user("lain@toopay.test"), env)).toBeNull()
    expect(allowedAdminEmail(user("satu@toopay.test.example"), env)).toBeNull()
  })

  it("refuses a listed email that was never verified", () => {
    expect(allowedAdminEmail(user("satu@toopay.test", "unverified"), env)).toBeNull()
    expect(allowedAdminEmail({ primaryEmailAddress: { emailAddress: "satu@toopay.test", verification: null } }, env)).toBeNull()
  })

  it("lets nobody in without a list, a user or an email", () => {
    expect(allowedAdminEmail(user("satu@toopay.test"), {})).toBeNull()
    expect(allowedAdminEmail(user(""), { ADMIN_EMAILS: "," })).toBeNull()
    expect(allowedAdminEmail(null, env)).toBeNull()
    expect(allowedAdminEmail({ primaryEmailAddress: null }, env)).toBeNull()
  })
})

describe("configuration", () => {
  it("needs both Clerk keys", () => {
    expect(isClerkConfigured({ NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk", CLERK_SECRET_KEY: "sk" })).toBe(true)
    expect(isClerkConfigured({ NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk" })).toBe(false)
    expect(isClerkConfigured({ CLERK_SECRET_KEY: "sk", NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "" })).toBe(false)
  })

  it("ignores blanks in ADMIN_EMAILS", () => {
    expect(adminEmails(env)).toEqual(["satu@toopay.test", "dua@toopay.test"])
  })
})
