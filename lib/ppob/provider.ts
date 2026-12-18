import "server-only"

import { MockProvider } from "./mock-provider"
import type { PpobProvider } from "./types"

export type { PpobProvider } from "./types"

let instance: PpobProvider | null = null

/**
 * Picks the supplier from PPOB_PROVIDER. To add a real supplier, implement PpobProvider
 * in a new file (e.g. digiflazz-provider.ts) and add a case below. Credentials are read
 * from env vars inside that implementation, so they never reach the client bundle.
 */
export function getProvider(): PpobProvider {
  if (instance) return instance

  const id = process.env.PPOB_PROVIDER ?? "mock"
  switch (id) {
    case "mock":
      instance = new MockProvider()
      break
    default:
      throw new Error(`Unknown PPOB_PROVIDER "${id}". Supported values: mock.`)
  }
  return instance
}
