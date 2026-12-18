"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2Icon } from "lucide-react"
import type { z } from "zod/mini"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { BillType } from "@/lib/ppob/types"
import { BILL_RULES } from "@/lib/bill-rules"
import { customerNumberForm } from "@/lib/forms"
import { ClientForm } from "@/components/shared/client-form"

type Props = {
  type: BillType
  loading: boolean
  onSubmit: (customerNo: string) => void
  /** Called on every edit so a previous inquiry result never sits next to a different number. */
  onEdit: () => void
  defaultValue?: string
}

export function CustomerNumberForm({ type, loading, onSubmit, onEdit, defaultValue = "" }: Props) {
  const rule = BILL_RULES[type]
  const schema = customerNumberForm(type)
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { customerNo: defaultValue },
  })

  const id = `widget-${type}-customer`
  const error = errors.customerNo?.message
  const field = register("customerNo", { onChange: onEdit })

  return (
    <ClientForm noValidate onSubmit={handleSubmit((values) => onSubmit(values.customerNo))} className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-semibold text-ink">
        {rule.fieldLabel}
      </label>
      <div className="flex gap-2">
        <Input
          id={id}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          placeholder={`Contoh: ${"1234567890123456".slice(0, rule.max).replace(/(\d{4})(?=\d)/g, "$1 ")}`}
          maxLength={rule.max + 6}
          aria-invalid={error ? true : undefined}
          aria-describedby={`${id}-${error ? "error" : "hint"}`}
          className="h-12 min-w-0 flex-1 text-lg font-semibold tracking-wide placeholder:font-normal placeholder:tracking-normal"
          {...field}
        />
        <Button type="submit" variant="secondary" className="h-12 min-w-20" disabled={loading}>
          {loading ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
          {loading ? <span className="sr-only">Mengecek</span> : "Cek"}
        </Button>
      </div>
      {error ? (
        <p id={`${id}-error`} className="text-sm font-medium text-danger">
          {error}
        </p>
      ) : (
        <p id={`${id}-hint`} className="text-sm text-ink-muted">
          {rule.hint}
        </p>
      )}
    </ClientForm>
  )
}
