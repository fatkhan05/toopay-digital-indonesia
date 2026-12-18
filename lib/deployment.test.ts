import { describe, expect, it } from "vitest"
import { isProductionDeployment, previewBuildWarning } from "./deployment"

describe("isProductionDeployment", () => {
  it("trusts VERCEL_ENV on Vercel", () => {
    expect(isProductionDeployment({ VERCEL_ENV: "production" })).toBe(true)
    expect(isProductionDeployment({ VERCEL_ENV: "preview" })).toBe(false)
    expect(isProductionDeployment({ VERCEL_ENV: "development" })).toBe(false)
  })

  it("lets VERCEL_ENV win over DEPLOY_ENV", () => {
    expect(isProductionDeployment({ VERCEL_ENV: "preview", DEPLOY_ENV: "production" })).toBe(false)
  })

  it("uses DEPLOY_ENV on other hosts", () => {
    expect(isProductionDeployment({ DEPLOY_ENV: "production" })).toBe(true)
    expect(isProductionDeployment({ DEPLOY_ENV: "staging" })).toBe(false)
  })

  it("treats an unset environment as non-production", () => {
    expect(isProductionDeployment({})).toBe(false)
  })
})

describe("previewBuildWarning", () => {
  it("warns on a hosted preview build", () => {
    expect(previewBuildWarning({ CI: "true" })).toMatch(/^PREVIEW MODE: noindex aktif \(DEPLOY_ENV=\(kosong\)\)/)
    expect(previewBuildWarning({ VERCEL: "1", VERCEL_ENV: "preview" })).toMatch(/^PREVIEW MODE: noindex aktif \(VERCEL_ENV=preview\)/)
  })

  it("stays quiet for production and for local builds", () => {
    expect(previewBuildWarning({ CI: "true", DEPLOY_ENV: "production" })).toBeNull()
    expect(previewBuildWarning({ VERCEL: "1", VERCEL_ENV: "production" })).toBeNull()
    expect(previewBuildWarning({})).toBeNull()
  })
})
