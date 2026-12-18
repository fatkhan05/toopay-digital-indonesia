"use client"

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react"
import type { OrderView } from "@/lib/orders/types"

/** Fired on window with the updated order (used by the dev payment simulator). */
export const ORDER_CHANGED_EVENT = "toopay:order-changed"

/**
 * Keeps an order fresh by reading GET /api/orders/[id]. Read-only: the browser never reports a payment
 * result; status changes come from the server (webhook, supplier, or the dev simulator).
 */
export function useOrder(initial: OrderView, { poll, intervalMs }: { poll: (order: OrderView) => boolean; intervalMs: number }) {
  const [order, setOrder] = useState(initial)
  const [offline, setOffline] = useState(false)
  const inFlight = useRef(false)
  const polling = poll(order)

  const refresh = useCallback(async (): Promise<OrderView | null> => {
    if (inFlight.current) return null
    inFlight.current = true
    try {
      const response = await fetch(`/api/orders/${initial.id}`, { cache: "no-store" })
      if (!response.ok) throw new Error(String(response.status))
      const data = (await response.json()) as { order: OrderView }
      setOrder(data.order)
      setOffline(false)
      return data.order
    } catch {
      setOffline(true)
      return null
    } finally {
      inFlight.current = false
    }
  }, [initial.id])

  useEffect(() => {
    const onChanged = (event: Event) => {
      const changed = (event as CustomEvent<OrderView>).detail
      if (changed.id === initial.id) setOrder(changed)
    }
    window.addEventListener(ORDER_CHANGED_EVENT, onChanged)
    return () => window.removeEventListener(ORDER_CHANGED_EVENT, onChanged)
  }, [initial.id])

  useEffect(() => {
    if (!polling) return
    const timer = setInterval(() => {
      if (!document.hidden) void refresh()
    }, intervalMs)
    return () => clearInterval(timer)
  }, [polling, refresh, intervalMs])

  return { order, setOrder, refresh, offline }
}

function subscribeSecond(callback: () => void) {
  const timer = setInterval(callback, 1000)
  return () => clearInterval(timer)
}

const currentSecond = () => Math.floor(Date.now() / 1000) * 1000

/**
 * Milliseconds left until `deadline`, corrected for the difference between the server and this device clock.
 * Null during server rendering, so the markup does not depend on the time it was rendered.
 */
export function useRemaining(deadline: string, serverNow: string): number | null {
  const [skew] = useState(() => (typeof window === "undefined" ? 0 : Date.parse(serverNow) - Date.now()))
  const now = useSyncExternalStore(subscribeSecond, currentSecond, () => null)
  return now === null ? null : Math.max(0, Date.parse(deadline) - (now + skew))
}

/** Milliseconds since `since` on the server clock, ticking every second. Null during server rendering. */
export function useElapsed(since: string | undefined, serverNow: string): number | null {
  const [skew] = useState(() => (typeof window === "undefined" ? 0 : Date.parse(serverNow) - Date.now()))
  const now = useSyncExternalStore(subscribeSecond, currentSecond, () => null)
  return now === null || !since ? null : Math.max(0, now + skew - Date.parse(since))
}
