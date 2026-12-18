import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 border border-transparent text-[15px] font-semibold whitespace-nowrap transition-[background-color,border-color,color,transform] duration-150 select-none focus-visible:outline-solid focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand/45 active:not-disabled:translate-y-px disabled:opacity-55 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[18px]",
  {
    variants: {
      variant: {
        default: "bg-brand text-white hover:bg-brand-hover active:bg-brand-hover",
        outline:
          "border-line-strong bg-white text-ink hover:border-brand hover:text-brand active:bg-brand-soft",
        secondary: "bg-brand-soft text-brand hover:bg-brand-soft-strong active:bg-brand-soft-strong",
        ghost: "text-ink hover:bg-canvas active:bg-brand-soft",
        destructive: "bg-danger-soft text-danger hover:bg-danger hover:text-white",
        link: "h-auto px-0 text-brand underline-offset-4 hover:underline",
      },
      size: {
        default: "h-11 rounded-xl px-5",
        sm: "h-10 rounded-xl px-4 text-sm",
        lg: "h-12 rounded-full px-7 text-base",
        icon: "size-11 rounded-xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
