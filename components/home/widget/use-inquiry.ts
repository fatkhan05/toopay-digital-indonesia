"use client"

import { useEffect, useRef, useState } from "react"
import type { BillType, InquiryResult } from "@/lib/ppob/types"

export type InquiryState =
  | { status: "idle" }
  | { status: "loading"; customerNo: string }
  | { status: "error"; customerNo: string; message: string; retryable: boolean }
  | { status: "success"; result: InquiryResult }

export function useInquiry(type: BillType) {
  const [state, setState] = useState<InquiryState>({ status: "idle" })
  const controllerRef = useRef<AbortController | null>(null)

  useEffect(() => () => controllerRef.current?.abort(), [])

  async function run(customerNo: string) {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    setState({ status: "loading", customerNo })

    try {
      const response = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, customerNo }),
        signal: controller.signal,
      })
      const body = (await response.json()) as { result?: InquiryResult; error?: string; code?: string }
      if (!response.ok || !body.result) {
        setState({
          status: "error",
          customerNo,
          message: body.error ?? "Pengecekan gagal. Coba lagi sebentar lagi.",
          retryable: body.code !== "not_found" && response.status !== 422,
        })
        return
      }
      setState({ status: "success", result: body.result })
    } catch {
      if (controller.signal.aborted) return
      setState({ status: "error", customerNo, message: "Koneksi terputus. Periksa internet Anda lalu coba lagi.", retryable: true })
    }
  }

  function reset() {
    controllerRef.current?.abort()
    setState({ status: "idle" })
  }

  return { state, run, reset }
}
