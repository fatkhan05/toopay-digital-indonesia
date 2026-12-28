"use client"

import { useActionState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { searchOrdersAction, type SearchState } from "@/lib/admin/actions"
import { EmptyState, OrderTable } from "./order-table"

const INITIAL: SearchState = { query: "" }

export function OrderSearch() {
  const [state, action, pending] = useActionState(searchOrdersAction, INITIAL)
  return (
    <section aria-labelledby="cari-title">
      <h2 id="cari-title" className="sr-only">
        Cari pesanan
      </h2>
      {/* A server action always posts, before hydration too, so the number never reaches the URL. */}
      <form action={action} className="max-w-2xl">
        <Label htmlFor="query">Cari pesanan</Label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <Input
            key={state.query}
            id="query"
            name="query"
            defaultValue={state.query}
            autoComplete="off"
            aria-describedby={state.error ? "query-help query-error" : "query-help"}
            aria-invalid={state.error ? true : undefined}
          />
          <Button type="submit" disabled={pending}>
            {pending ? "Mencari..." : "Cari"}
          </Button>
        </div>
        <p id="query-help" className="mt-2 text-sm text-ink-muted">
          Nomor pesanan, 4 karakter terakhirnya, atau nomor HP/pelanggan lengkap.
        </p>
        {state.error && (
          <p id="query-error" role="alert" className="mt-1 text-sm font-medium text-danger">
            {state.error}
          </p>
        )}
      </form>
      <div aria-live="polite">
        {state.results && (
          <div className="mt-5" data-testid="search-results">
            {state.results.length > 0 ? (
              <>
                <p className="mb-2 text-sm font-semibold text-ink">{state.results.length} pesanan cocok</p>
                <OrderTable rows={state.results} label="Hasil pencarian" />
              </>
            ) : (
              <EmptyState title="Tidak ada yang cocok">Periksa lagi nomornya. Nomor HP dan nomor pelanggan harus ditulis lengkap.</EmptyState>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
