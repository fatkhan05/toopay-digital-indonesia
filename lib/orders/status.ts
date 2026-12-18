// Order lifecycle. Client-safe: the status page and the API share these definitions.
//
//   DRAFT ──> MENUNGGU_PEMBAYARAN ──> DIPROSES ──> BERHASIL
//     │              │    │               └──────> REFUND_DIPROSES
//     │              │    └──> GAGAL (payment failed, nothing was charged)
//     └──────────────┴──────> KADALUARSA (not paid before the deadline)
//
// A paid order can never go straight to GAGAL: once money has moved, a supplier failure
// must pass through REFUND_DIPROSES so the refund is tracked instead of silently dropped.

export const ORDER_STATUSES = [
  "DRAFT",
  "MENUNGGU_PEMBAYARAN",
  "DIPROSES",
  "BERHASIL",
  "GAGAL",
  "KADALUARSA",
  "REFUND_DIPROSES",
] as const

export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  DRAFT: ["MENUNGGU_PEMBAYARAN", "KADALUARSA"],
  MENUNGGU_PEMBAYARAN: ["DIPROSES", "GAGAL", "KADALUARSA"],
  DIPROSES: ["BERHASIL", "REFUND_DIPROSES"],
  BERHASIL: [],
  GAGAL: [],
  KADALUARSA: [],
  REFUND_DIPROSES: [],
}

export class IllegalTransitionError extends Error {
  constructor(
    readonly from: OrderStatus,
    readonly to: OrderStatus
  ) {
    super(`Illegal order transition ${from} -> ${to}`)
    this.name = "IllegalTransitionError"
  }
}

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to)
}

/** Returns the target status, or throws when the move is not in ORDER_TRANSITIONS. */
export function transition(from: OrderStatus, to: OrderStatus): OrderStatus {
  if (!canTransition(from, to)) throw new IllegalTransitionError(from, to)
  return to
}

export function isFinal(status: OrderStatus): boolean {
  return ORDER_TRANSITIONS[status].length === 0
}

export function isOrderStatus(value: unknown): value is OrderStatus {
  return typeof value === "string" && (ORDER_STATUSES as readonly string[]).includes(value)
}

export type StatusTone = "neutral" | "pending" | "success" | "danger"

export const STATUS_DISPLAY: Record<OrderStatus, { label: string; tone: StatusTone }> = {
  DRAFT: { label: "Belum dikonfirmasi", tone: "neutral" },
  MENUNGGU_PEMBAYARAN: { label: "Menunggu pembayaran", tone: "pending" },
  DIPROSES: { label: "Sedang diproses", tone: "pending" },
  BERHASIL: { label: "Berhasil", tone: "success" },
  GAGAL: { label: "Pembayaran gagal", tone: "danger" },
  KADALUARSA: { label: "Kedaluwarsa", tone: "neutral" },
  REFUND_DIPROSES: { label: "Refund diproses", tone: "pending" },
}
