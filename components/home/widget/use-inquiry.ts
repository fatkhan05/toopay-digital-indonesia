"use client"

import { useEffect, useRef, useState } from "react"
import type { InquiryResult } from "@/lib/ppob/types"

/** What a check card shows once found: a bill customer, an e-wallet holder or a game nickname. */
export type CheckedAccount = { customerName: string; details: { label: string; value: string }[] }

export type CheckState<R extends CheckedAccount = CheckedAccount> =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string; code?: string; retryable: boolean; retry: () => void }
  | { status: "success"; result: R }

/** Posts a check to the server, cancels the previous one, and keeps the result for the request that is still current. */
function useCheck<R extends CheckedAccount>(endpoint: string, pick: (body: Record<string, unknown>) => R | undefined) {
  const [state, setState] = useState<CheckState<R>>({ status: "idle" })
  const controllerRef = useRef<AbortController | null>(null)

  useEffect(() => () => controllerRef.current?.abort(), [])

  async function run(payload: Record<string, unknown>) {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    setState({ status: "loading" })
    const retry = () => void run(payload)

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal,
      })
      const body = (await response.json()) as Record<string, unknown> & { error?: string; code?: string }
      const result = response.ok ? pick(body) : undefined
      if (!result) {
        // Not found, already paid, not issued yet and invalid input will not change by trying again.
        const final = ["not_found", "already_paid", "not_issued"].includes(body.code ?? "") || response.status === 422
        setState({ status: "error", message: body.error ?? "Pengecekan gagal. Coba lagi sebentar lagi.", code: body.code, retryable: !final, retry })
        return
      }
      setState({ status: "success", result })
    } catch {
      if (controller.signal.aborted) return
      setState({ status: "error", message: "Koneksi terputus. Periksa internet Anda lalu coba lagi.", retryable: true, retry })
    }
  }

  function reset() {
    controllerRef.current?.abort()
    setState({ status: "idle" })
  }

  return { state, run, reset }
}

export type InquiryOptions = { billerId?: string; months?: number }

export function useInquiry(type: InquiryResult["type"]) {
  const check = useCheck<InquiryResult>("/api/inquiry", (body) => body.result as InquiryResult | undefined)
  return { ...check, run: (customerNo: string, options: InquiryOptions = {}) => check.run({ type, customerNo, ...options }) }
}

export type AccountRequest = { kind: "ewallet"; walletId: string; customerNo: string } | { kind: "game"; gameId: string; userId: string; zoneId?: string }

export function useAccountCheck() {
  return useCheck<CheckedAccount>("/api/account-check", (body) => {
    const account = body.account as { name: string; details: CheckedAccount["details"] } | undefined
    return account ? { customerName: account.name, details: account.details } : undefined
  })
}
