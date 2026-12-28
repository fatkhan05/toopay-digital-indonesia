import { NotFoundMessage } from "@/components/layout/not-found-message"

/** notFound() inside a public page, e.g. an unknown order: the site layout supplies header and footer. */
export default function NotFound() {
  return <NotFoundMessage />
}
