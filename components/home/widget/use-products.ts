"use client"

import { useEffect, useState } from "react"
import type { Product } from "@/lib/ppob/types"

type Settled =
  | { status: "success"; products: Product[]; isMock: boolean }
  | { status: "error"; message: string }

export type ProductsState = { status: "idle" } | { status: "loading" } | Settled

// Denominations rarely change during a visit, so each query is fetched once per page load.
const cache = new Map<string, Extract<Settled, { status: "success" }>>()

export function useProducts(query: Record<string, string> | null) {
  const key = query ? new URLSearchParams(query).toString() : null
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ key: string; attempt: number; state: Settled } | null>(null)

  useEffect(() => {
    if (!key || cache.has(key)) return
    const controller = new AbortController()

    fetch(`/api/products?${key}`, { signal: controller.signal })
      .then(async (response) => {
        const body = (await response.json()) as { products?: Product[]; isMock?: boolean; error?: string }
        if (!response.ok || !body.products) throw new Error(body.error)
        const state = { status: "success" as const, products: body.products, isMock: Boolean(body.isMock) }
        cache.set(key, state)
        setResult({ key, attempt, state })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        const message = error instanceof Error && error.message ? error.message : "Nominal belum bisa dimuat. Periksa koneksi internet Anda."
        setResult({ key, attempt, state: { status: "error", message } })
      })

    return () => controller.abort()
  }, [key, attempt])

  let state: ProductsState
  if (!key) state = { status: "idle" }
  else if (cache.has(key)) state = cache.get(key)!
  else if (result && result.key === key && result.attempt === attempt) state = result.state
  else state = { status: "loading" }

  return { state, retry: () => setAttempt((value) => value + 1) }
}
