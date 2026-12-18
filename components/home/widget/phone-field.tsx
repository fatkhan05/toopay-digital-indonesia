"use client"

import type { UseFormRegisterReturn } from "react-hook-form"
import { Input } from "@/components/ui/input"
import type { Operator } from "@/lib/operators"

type Props = {
  id: string
  label: string
  registration: UseFormRegisterReturn
  operator: Operator | null
  /** Show the operator chip, which stands in for the operator logo. */
  showOperator?: boolean
  error: string | null
  hint?: string
}

export function PhoneField({ id, label, registration, operator, showOperator = true, error, hint }: Props) {
  const describedBy = [error ? `${id}-error` : null, hint && !error ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        <Input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="0812 3456 7890"
          maxLength={18}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className="h-12 pr-28 text-lg font-semibold tracking-wide placeholder:font-normal placeholder:tracking-normal"
          {...registration}
        />
        {showOperator && operator && (
          // [OPERATOR LOGO] Name chip until operator logo files exist (public/icons/README.md).
          <span
            key={operator.id}
            data-placeholder="operator-logo"
            className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 rounded-lg bg-brand-soft px-2.5 py-1 text-sm font-bold text-brand duration-200 animate-in fade-in-0 zoom-in-90"
          >
            {operator.name}
          </span>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {showOperator && operator ? `Operator terdeteksi: ${operator.name}` : ""}
      </p>
      {error ? (
        <p id={`${id}-error`} className="text-sm font-medium text-danger">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="text-sm text-ink-muted">
            {hint}
          </p>
        )
      )}
    </div>
  )
}
