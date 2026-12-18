import type { Order } from "./types"

export type OrderStore = {
  get(id: string): Order | undefined
  save(order: Order): void
  all(): Order[]
  /** Runs fn after every earlier call for the same order has finished, so two requests never interleave. */
  withLock<T>(id: string, fn: () => Promise<T>): Promise<T>
}

// TEMPORARY: orders live in process memory. Replace with a database (with a unique key on the
// order ID and row locking) before going live: this is lost on restart and not shared between instances.
export function createOrderStore(): OrderStore {
  const orders = new Map<string, Order>()
  const locks = new Map<string, Promise<void>>()

  return {
    get: (id) => orders.get(id),
    save: (order) => void orders.set(order.id, order),
    all: () => [...orders.values()],
    async withLock(id, fn) {
      const previous = locks.get(id) ?? Promise.resolve()
      let release!: () => void
      const current = new Promise<void>((resolve) => (release = resolve))
      const tail = previous.then(() => current)
      locks.set(id, tail)
      await previous
      try {
        return await fn()
      } finally {
        release()
        if (locks.get(id) === tail) locks.delete(id)
      }
    },
  }
}
