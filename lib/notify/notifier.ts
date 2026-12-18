import "server-only"

import { MockNotifier } from "./mock-notifier"
import type { Notifier } from "./types"

let instance: Notifier | null = null

/** Picks the receipt sender from NOTIFIER. A real one reads its API key from env vars inside its own file. */
export function getNotifier(): Notifier {
  if (instance) return instance
  const id = process.env.NOTIFIER ?? "mock"
  switch (id) {
    case "mock":
      instance = new MockNotifier()
      break
    default:
      throw new Error(`Unknown NOTIFIER "${id}". Supported values: mock.`)
  }
  return instance
}
