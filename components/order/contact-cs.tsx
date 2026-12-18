import { MessageCircleIcon } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { getWhatsAppUrl, site } from "@/data/site"
import { cn } from "cn"

type Props = { message: string; label: string; orderId: string; variant?: "default" | "outline"; className?: string }

/**
 * WhatsApp button with a prepared message. Without a WhatsApp number (NEXT_PUBLIC_WHATSAPP_NUMBER),
 * the buyer gets the email address and the order ID to quote instead.
 */
export function ContactCs({ message, label, orderId, variant = "outline", className }: Props) {
  const whatsappUrl = getWhatsAppUrl(message)
  if (whatsappUrl) {
    return (
      <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" data-testid="contact-cs" className={cn(buttonVariants({ variant }), className)}>
        <MessageCircleIcon className="size-4" aria-hidden="true" />
        {label}
      </a>
    )
  }
  return (
    <p data-testid="contact-cs" className={cn("rounded-xl bg-canvas px-4 py-3 text-sm leading-relaxed text-ink", className)}>
      {label}: kirim email ke <span className="font-semibold">{site.email}</span> dengan nomor pesanan <span className="font-mono font-semibold break-all">{orderId}</span>.
    </p>
  )
}
