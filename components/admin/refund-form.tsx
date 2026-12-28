"use client"

import { useActionState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { recordRefundAction, type RefundState } from "@/lib/admin/actions"

const INITIAL: RefundState = { reference: "" }

export function RefundForm({ orderId }: { orderId: string }) {
  const [state, action, pending] = useActionState(recordRefundAction.bind(null, orderId), INITIAL)
  return (
    <form action={action} className="mt-4">
      <Label htmlFor="reference">Nomor referensi transfer</Label>
      <Input
        key={state.reference}
        id="reference"
        name="reference"
        className="mt-2"
        defaultValue={state.reference}
        autoComplete="off"
        aria-describedby={state.error ? "reference-error" : undefined}
        aria-invalid={state.error ? true : undefined}
      />
      {state.error && (
        <p id="reference-error" role="alert" className="mt-1.5 text-sm font-medium text-danger">
          {state.error}
        </p>
      )}
      <Button type="submit" className="mt-3 w-full sm:w-auto" disabled={pending}>
        {pending ? "Menyimpan..." : "Catat refund terkirim"}
      </Button>
    </form>
  )
}
