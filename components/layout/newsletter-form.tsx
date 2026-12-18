"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { notify } from "@/lib/toast"
import { Loader2Icon } from "lucide-react"
import { newsletterForm } from "@/lib/forms"
import { ClientForm } from "@/components/shared/client-form"

type FormValues = { email: string }

export function NewsletterForm({ isTestMode }: { isTestMode: boolean }) {
  const [serverError, setServerError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(newsletterForm), mode: "onSubmit" })

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null)
    const response = await fetch("/api/newsletter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    }).catch(() => null)

    if (!response?.ok) {
      const body = (await response?.json().catch(() => null)) as { error?: string } | null
      setServerError(body?.error ?? "Email belum terkirim. Periksa koneksi lalu coba lagi.")
      return
    }
    reset()
    notify("success", isTestMode ? "Mode uji: format email benar, tetapi belum disimpan." : "Terima kasih, email Anda sudah terdaftar.")
  })

  const error = errors.email?.message ?? serverError

  return (
    <ClientForm onSubmit={onSubmit} noValidate className="flex flex-col gap-2">
      <label htmlFor="newsletter-email" className="text-sm font-semibold text-white">
        Email untuk info promo
      </label>
      <div className="flex gap-2">
        <input
          id="newsletter-email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="nama@email.com"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "newsletter-error" : undefined}
          {...register("email")}
          className="h-11 min-w-0 flex-1 rounded-xl border border-white/30 bg-white px-3.5 text-[15px] text-ink placeholder:text-ink-muted focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white aria-invalid:border-danger"
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-brand px-4 text-[15px] font-semibold text-white hover:bg-brand-hover focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white active:bg-brand-hover disabled:opacity-60"
        >
          {isSubmitting && <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />}
          Daftar
        </button>
      </div>
      <p id="newsletter-error" role="alert" className="min-h-5 text-sm font-medium text-danger-on-navy">
        {error}
      </p>
    </ClientForm>
  )
}
