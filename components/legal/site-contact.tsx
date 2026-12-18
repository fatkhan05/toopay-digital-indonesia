import { formatWhatsAppDisplay, getWhatsAppNumber, site } from "@/data/site"
import { ContactBlock } from "./legal-page"

export function SiteContact() {
  const whatsapp = getWhatsAppNumber()
  return <ContactBlock name={site.legalName} address={site.address} email={site.email} whatsapp={whatsapp ? formatWhatsAppDisplay(whatsapp) : null} />
}
