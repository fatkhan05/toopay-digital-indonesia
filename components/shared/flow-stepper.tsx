import { CheckIcon } from "lucide-react"
import { cn } from "cn"

export type FlowStep = {
  title: string
  description?: string
  /** "guide" is the neutral look used to explain the flow before any order exists. */
  state: "done" | "current" | "upcoming" | "failed" | "guide"
}

/**
 * Horizontal flow shared by "Cara Mudah" on the homepage and the transaction status page,
 * so the steps a visitor reads before buying are the same steps they watch afterwards.
 */
export function FlowStepper({ steps, label, className }: { steps: FlowStep[]; label: string; className?: string }) {
  return (
    <ol aria-label={label} className={cn("grid gap-6 sm:grid-cols-(--steps) sm:gap-4", className)} style={{ "--steps": `repeat(${steps.length}, minmax(0, 1fr))` } as React.CSSProperties}>
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1
        return (
          <li key={step.title} className="relative flex gap-4 sm:flex-col sm:gap-3" aria-current={step.state === "current" ? "step" : undefined}>
            {!isLast && (
              <span
                aria-hidden="true"
                className={cn(
                  "absolute top-8 bottom-[-1.5rem] left-[11px] w-0.5 sm:top-[11px] sm:right-[-1rem] sm:bottom-auto sm:left-8 sm:h-0.5 sm:w-auto",
                  step.state === "done" ? "bg-brand" : step.state === "guide" ? "bg-brand-soft-strong" : "bg-line"
                )}
              />
            )}
            <span
              aria-hidden="true"
              className={cn(
                "relative z-10 mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold",
                step.state === "done" && "border-brand bg-brand text-white",
                step.state === "current" && "border-brand bg-white text-brand",
                step.state === "upcoming" && "border-line-strong bg-white text-ink-muted",
                step.state === "failed" && "border-danger bg-danger text-white",
                step.state === "guide" && "border-brand bg-brand text-white"
              )}
            >
              {step.state === "done" ? <CheckIcon className="size-3.5" strokeWidth={3} /> : index + 1}
            </span>
            <div className="min-w-0">
              <p className="text-base font-bold text-ink">
                <span className="sr-only">
                  Langkah {index + 1}
                  {step.state === "done" ? ", selesai" : step.state === "current" ? ", sedang berlangsung" : step.state === "failed" ? ", gagal" : ""}:{" "}
                </span>
                {step.title}
              </p>
              {step.description && <p className="mt-1 text-[15px] leading-relaxed text-ink-muted">{step.description}</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
