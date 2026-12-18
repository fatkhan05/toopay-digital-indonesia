"use client"

import { useCallback, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { ChevronDownIcon, Loader2Icon } from "lucide-react"
import type { z } from "zod/mini"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { gameAccountForm } from "@/lib/forms"
import { GAMES, getGame, type Game, type GameId } from "@/lib/ppob/catalog"
import { productLabel, productTotal } from "@/lib/ppob/labels"
import { BuyFooter } from "./buy-footer"
import { DenominationGrid } from "./denomination-grid"
import { InquiryResult } from "./inquiry-result"
import type { PrefillTarget } from "./tabs"
import type { WidgetSelection } from "./types"
import { useAccountCheck } from "./use-inquiry"
import { useProducts } from "./use-products"
import { ClientForm } from "@/components/shared/client-form"

type AccountSchema = ReturnType<typeof gameAccountForm>

function GameAccount({ game, active, prefill }: { game: Game; active: boolean; prefill?: PrefillTarget }) {
  const schema = gameAccountForm(game)
  const form = useForm<z.input<AccountSchema>, unknown, z.output<AccountSchema>>({
    resolver: zodResolver(schema),
    defaultValues: { userId: prefill?.customerNo ?? "", zoneId: prefill?.zoneId ?? "" },
  })
  const { errors } = form.formState
  const account = useAccountCheck()
  const [checked, setChecked] = useState<z.output<AccountSchema> | null>(null)
  const [pickedSku, setPickedSku] = useState<string | null>(prefill?.sku ?? null)

  const verified = account.state.status === "success" && checked ? checked : null
  const { state, retry } = useProducts(verified ? { category: "game", game: game.id } : null)
  const product = state.status === "success" ? state.products.find((item) => item.sku === pickedSku) : undefined

  const selection: WidgetSelection | null =
    verified && product ? { sku: product.sku, customerNo: verified.userId, zoneId: verified.zoneId, title: productLabel(product), total: productTotal(product) } : null

  function onEdit() {
    if (account.state.status !== "idle") account.reset()
    setChecked(null)
  }

  function submit(values: z.output<AccountSchema>) {
    setChecked(values)
    void account.run({ kind: "game", gameId: game.id, userId: values.userId, zoneId: values.zoneId })
  }

  const userField = form.register("userId", { onChange: onEdit })
  const zoneField = form.register("zoneId", { onChange: onEdit })
  const zone = game.zone
  const describe = (field: "userId" | "zoneId") => (errors[field] ? `widget-game-${field}-error` : "widget-game-hint")

  return (
    <div className="flex flex-col gap-5">
      <ClientForm noValidate onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-3">
        <div className={zone ? "grid grid-cols-[minmax(0,1fr)_minmax(0,8.5rem)] gap-2" : "grid"}>
          <div className="flex min-w-0 flex-col gap-2">
            <label htmlFor="widget-game-user" className="text-sm font-semibold text-ink">
              {game.userId.label}
            </label>
            <Input
              id="widget-game-user"
              inputMode="numeric"
              autoComplete="off"
              placeholder="Contoh: 12345678"
              aria-invalid={errors.userId ? true : undefined}
              aria-describedby={describe("userId")}
              className="h-12 text-lg font-semibold tracking-wide placeholder:font-normal placeholder:tracking-normal"
              {...userField}
            />
          </div>
          {zone && (
            <div className="flex min-w-0 flex-col gap-2">
              <label htmlFor="widget-game-zone" className="text-sm font-semibold text-ink">
                {zone.label}
              </label>
              {zone.kind === "number" ? (
                <Input
                  id="widget-game-zone"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="1234"
                  aria-invalid={errors.zoneId ? true : undefined}
                  aria-describedby={describe("zoneId")}
                  className="h-12 text-lg font-semibold tracking-wide placeholder:font-normal placeholder:tracking-normal"
                  {...zoneField}
                />
              ) : (
                <div className="relative">
                  <select
                    id="widget-game-zone"
                    aria-invalid={errors.zoneId ? true : undefined}
                    aria-describedby={describe("zoneId")}
                    className="h-12 w-full appearance-none rounded-xl border border-input bg-white pr-9 pl-3 text-base font-semibold text-ink hover:border-brand focus-visible:border-brand focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-brand/35 aria-invalid:border-danger"
                    {...zoneField}
                  >
                    <option value="">Pilih</option>
                    {zone.options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-ink-muted" aria-hidden="true" />
                </div>
              )}
            </div>
          )}
        </div>
        {errors.userId || errors.zoneId ? (
          <div className="flex flex-col gap-1">
            {errors.userId && (
              <p id="widget-game-userId-error" className="text-sm font-medium text-danger">
                {errors.userId.message}
              </p>
            )}
            {errors.zoneId && (
              <p id="widget-game-zoneId-error" className="text-sm font-medium text-danger">
                {errors.zoneId.message}
              </p>
            )}
          </div>
        ) : (
          <p id="widget-game-hint" className="text-sm text-ink-muted">
            {zone ? `${game.userId.hint} ${zone.hint}` : game.userId.hint}
          </p>
        )}
        <Button type="submit" variant="secondary" className="h-12 w-full" disabled={account.state.status === "loading"}>
          {account.state.status === "loading" ? <Loader2Icon className="animate-spin" aria-hidden="true" /> : null}
          {account.state.status === "loading" ? "Mengecek akun..." : "Cek akun"}
        </Button>
      </ClientForm>
      <InquiryResult state={account.state} foundLabel="Akun ditemukan" confirmHint="Pastikan nickname di atas milik Anda sebelum membayar." groupDigits={false} />
      {(verified || account.state.status === "idle") && (
        <DenominationGrid
          name="game-denomination"
          legend={`Pilih jumlah ${game.currency}`}
          state={state}
          selectedSku={product?.sku ?? null}
          onSelect={(item) => setPickedSku(item.sku)}
          onRetry={retry}
          emptyMessage={`Isi ${game.userId.label} lalu tekan Cek akun. Nickname tampil dulu, baru pilihan ${game.currency}.`}
        />
      )}
      <BuyFooter active={active} selection={selection} pendingHint={verified ? `Pilih jumlah ${game.currency} dulu` : "Cek akun dulu"} />
    </div>
  )
}

export function GamePanel({ active, prefill }: { active: boolean; prefill?: PrefillTarget }) {
  const [gameId, setGameId] = useState<GameId | null>(prefill?.gameId ?? null)
  const game = getGame(gameId ?? undefined)
  // A game tapped before hydration is checked in the DOM but never fired onChange: adopt it on mount.
  const adoptChecked = useCallback((node: HTMLFieldSetElement | null) => {
    const value = node?.querySelector<HTMLInputElement>("input:checked")?.value as GameId | undefined
    if (value) setGameId((current) => current ?? value)
  }, [])

  return (
    <div className="flex flex-col gap-5">
      <fieldset ref={adoptChecked}>
        <legend className="mb-2 text-sm font-semibold text-ink">Pilih game</legend>
        {/* [GAME LOGO] Names render as text until logo files exist (public/icons/README.md). */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {GAMES.map((item) => (
            <label
              key={item.id}
              className="flex min-h-11 items-center rounded-xl border border-line bg-white px-3.5 py-2.5 text-[15px] font-bold text-ink transition-colors hover:border-brand/60 has-checked:border-brand has-checked:bg-brand-soft has-checked:text-brand has-focus-visible:outline-solid has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand/45 sm:justify-center sm:text-center"
            >
              <input type="radio" name="game" value={item.id} checked={gameId === item.id} onChange={() => setGameId(item.id)} className="sr-only" />
              {item.name}
            </label>
          ))}
        </div>
      </fieldset>
      {game ? (
        // Remount per game: each has its own ID rules and products.
        <GameAccount key={game.id} game={game} active={active} prefill={prefill?.gameId === game.id ? prefill : undefined} />
      ) : (
        <>
          <p className="rounded-2xl bg-canvas px-4 py-5 text-[15px] leading-relaxed text-ink-muted">Pilih game dulu, lalu isi ID akun Anda.</p>
          <BuyFooter active={active} selection={null} pendingHint="Pilih game dulu" />
        </>
      )}
    </div>
  )
}
