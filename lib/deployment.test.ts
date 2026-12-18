import { describe, expect, it } from "vitest"
import { isProductionDeployment } from "./deployment"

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
