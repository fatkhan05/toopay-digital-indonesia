"use client"

import { useState } from "react"
import Link from "next/link"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2Icon } from "lucide-react"
import type { z } from "zod/mini"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatDateTime, formatRupiah } from "@/lib/format"
import type { OrderSummary } from "@/lib/orders/types"
import { lookupByIdForm, lookupByPhoneForm } from "@/lib/forms"
import { StatusBadge } from "./status-badge"
import { ClientForm } from "@/components/shared/client-form"

type Mode = "id" | "phone"
type Outcome = { mode: Mode; results: OrderSummary[] } | { mode: Mode; error: string }

async function lookup(body: unknown): Promise<{ results: OrderSummary[] } | { error: string }> {
  try {
    const response = await fetch("/api/orders/lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
    const data = (await response.json().catch(() => ({}))) as { results?: OrderSummary[]; error?: string }
    if (!response.ok || !data.results) return { error: data.error ?? "Pengecekan gagal. Coba lagi sebentar lagi." }
    return { results: data.results }
  } catch {
    return { error: "Koneksi terputus. Periksa internet Anda lalu coba lagi." }
  }
}

export function StatusLookup() {
  const [mode, setMode] = useState<Mode>("id")
  const [outcome, setOutcome] = useState<Outcome | null>(null)

  function onModeChange(next: Mode) {
    setMode(next)
    setOutcome(null)
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-card border border-line bg-white p-5 sm:p-6">
        <fieldset>
          <legend className="text-sm font-semibold text-ink">Cari pakai</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {(
              [
                { value: "id", label: "Nomor pesanan" },
                { value: "phone", label: "Nomor HP" },
              ] as const
            ).map((option) => (
              <label
                key={option.value}
                className="flex h-11 items-center justify-center rounded-xl border border-line bg-white px-3 text-[15px] font-bold text-ink transition-colors hover:border-brand/60 has-checked:border-brand has-checked:bg-brand-soft has-checked:text-brand has-focus-visible:outline-solid has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand/45"
              >
                <input type="radio" name="lookup-mode" value={option.value} checked={mode === option.value} onChange={() => onModeChange(option.value)} className="sr-only" />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-5">
          {mode === "id" ? <ByOrderId onOutcome={setOutcome} /> : <ByPhone onOutcome={setOutcome} />}
        </div>
      </div>

      <div aria-live="polite">{outcome && <Results outcome={outcome} />}</div>
    </div>
  )
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} role="alert" className="text-sm font-medium text-danger">
      {message}
    </p>
  )
}

function SubmitButton({ loading }: { loading: boolean }) {
  return (
    <Button type="submit" size="lg" className="mt-1 w-full sm:w-auto sm:min-w-44" disabled={loading}>
      {loading && <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />}
      {loading ? "Mengecek..." : "Cek status"}
    </Button>
  )
}

function ByOrderId({ onOutcome }: { onOutcome: (outcome: Outcome) => void }) {
  const schema = lookupByIdForm
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { orderId: "" } })
  const { errors, isSubmitting } = form.formState

  async function submit(values: z.output<typeof schema>) {
    const result = await lookup({ mode: "id", ...values })
    onOutcome("error" in result ? { mode: "id", error: result.error } : { mode: "id", results: result.results })
  }

  return (
    <ClientForm noValidate onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-2">
      <label htmlFor="lookup-order-id" className="text-sm font-semibold text-ink">
        Nomor pesanan
      </label>
      <Input
        id="lookup-order-id"
        autoComplete="off"
        spellCheck={false}
        placeholder="Contoh: 3f2b1c4d-0a1b-4c2d-8e3f-1a2b3c4d5e6f"
        className="font-mono text-sm"
        aria-invalid={errors.orderId ? true : undefined}
        aria-describedby={errors.orderId ? "lookup-order-id-error" : "lookup-order-id-hint"}
        {...form.register("orderId")}
      />
      {errors.orderId ? (
        <FieldError id="lookup-order-id-error" message={errors.orderId.message} />
      ) : (
        <p id="lookup-order-id-hint" className="text-sm text-ink-muted">
          Tertera di halaman pembayaran dan struk. Tempel utuh, termasuk tanda hubung.
        </p>
      )}
      <SubmitButton loading={isSubmitting} />
    </ClientForm>
  )
}

function ByPhone({ onOutcome }: { onOutcome: (outcome: Outcome) => void }) {
  const schema = lookupByPhoneForm
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({ resolver: zodResolver(schema), defaultValues: { phone: "", suffix: "" } })
  const { errors, isSubmitting } = form.formState

  async function submit(values: z.output<typeof schema>) {
    const result = await lookup({ mode: "phone", ...values })
    onOutcome("error" in result ? { mode: "phone", error: result.error } : { mode: "phone", results: result.results })
  }

  return (
    <ClientForm noValidate onSubmit={form.handleSubmit(submit)} className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_200px]">
      <div className="flex flex-col gap-2">
        <label htmlFor="lookup-phone" className="text-sm font-semibold text-ink">
          Nomor HP
        </label>
        <Input
          id="lookup-phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder="Contoh: 0812 3456 7890"
          aria-invalid={errors.phone ? true : undefined}
          aria-describedby={errors.phone ? "lookup-phone-error" : "lookup-phone-hint"}
          {...form.register("phone")}
        />
        {errors.phone ? (
          <FieldError id="lookup-phone-error" message={errors.phone.message} />
        ) : (
          <p id="lookup-phone-hint" className="text-sm text-ink-muted">
            Nomor tujuan pulsa/e-wallet, atau nomor HP yang Anda isi saat checkout.
          </p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="lookup-suffix" className="text-sm font-semibold text-ink">
          4 karakter terakhir
        </label>
        <Input
          id="lookup-suffix"
          autoComplete="off"
          spellCheck={false}
          maxLength={4}
          placeholder="Contoh: 3f9a"
          className="font-mono"
          aria-invalid={errors.suffix ? true : undefined}
          aria-describedby={errors.suffix ? "lookup-suffix-error" : "lookup-suffix-hint"}
          {...form.register("suffix")}
        />
        {errors.suffix ? (
          <FieldError id="lookup-suffix-error" message={errors.suffix.message} />
        ) : (
          <p id="lookup-suffix-hint" className="text-sm text-ink-muted">
            Dari nomor pesanan.
          </p>
        )}
      </div>
      <div className="sm:col-span-2">
        <SubmitButton loading={isSubmitting} />
      </div>
    </ClientForm>
  )
}

function Results({ outcome }: { outcome: Outcome }) {
  if ("error" in outcome) {
    return <p className="rounded-card bg-danger-soft px-5 py-4 text-[15px] font-medium text-danger">{outcome.error}</p>
  }
  if (outcome.results.length === 0) {
    return (
      <div className="rounded-card border border-line bg-white px-5 py-6">
        <p className="text-base font-bold text-ink">Pesanan tidak ditemukan</p>
        <p className="mt-1 text-[15px] text-ink-muted">
          {outcome.mode === "id"
            ? "Periksa lagi nomor pesanannya. Pesanan yang belum dikonfirmasi pembayarannya tidak bisa dicek di sini."
            : "Periksa nomor HP dan 4 karakter terakhir nomor pesanan. Pesanan yang belum dikonfirmasi pembayarannya tidak tampil."}
        </p>
      </div>
    )
  }

  return (
    <ul className="flex flex-col gap-3" aria-label="Hasil pencarian">
      {outcome.results.map((result) => (
        <li key={`${result.idSuffix}-${result.createdAt}`} className="rounded-card border border-line bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StatusBadge status={result.status} />
            <p className="text-[13px] text-ink-muted">{formatDateTime(result.createdAt)}</p>
          </div>
          <p className="mt-3 text-lg font-extrabold text-ink">{result.productLabel}</p>
          <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[15px]">
            <dt className="text-ink-muted">Nomor tujuan</dt>
            <dd className="font-mono font-semibold text-ink">{result.customerNoMasked}</dd>
            <dt className="text-ink-muted">Nomor pesanan</dt>
            <dd className="font-mono font-semibold text-ink">…{result.idSuffix}</dd>
            <dt className="text-ink-muted">Total</dt>
            <dd className="font-semibold text-ink">{formatRupiah(result.total)}</dd>
          </dl>
          {result.receiptPath ? (
            <Link href={result.receiptPath} className="mt-3 inline-flex min-h-11 items-center text-[15px] font-semibold text-brand underline-offset-4 hover:underline">
              Lihat detail & struk
            </Link>
          ) : (
            <p className="mt-3 text-sm text-ink-muted">Token dan nomor SN hanya tampil di halaman struk. Buka dengan mencari pakai nomor pesanan lengkap.</p>
          )}
        </li>
      ))}
    </ul>
  )
}
