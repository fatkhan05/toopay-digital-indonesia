import "server-only"

import { randomUUID } from "node:crypto"
import type { Notifier, OutgoingMessage } from "./types"

export type OutboxEntry = OutgoingMessage & { id: string; sentAt: string }

// TEMPORARY: the mock keeps messages in process memory so /dev/outbox can show them. Nothing is sent.
const globals = globalThis as unknown as { __toopayOutbox?: OutboxEntry[] }
const outbox = (globals.__toopayOutbox ??= [])
const MAX_ENTRIES = 200

export function readOutbox(): OutboxEntry[] {
  return [...outbox]
}

export class MockNotifier implements Notifier {
  readonly id = "mock"
  readonly isMock = true

  async send(message: OutgoingMessage): Promise<void> {
    outbox.unshift({ ...message, id: randomUUID(), sentAt: new Date().toISOString() })
    outbox.length = Math.min(outbox.length, MAX_ENTRIES)
  }
}
