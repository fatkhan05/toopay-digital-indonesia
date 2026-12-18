// Toasts load on demand: sonner and its <Toaster> are fetched the first time a toast is shown, so pages
// where nobody copies a code never download them. Client components only.

export const TOASTER_REQUEST = "toopay:toaster-request"
export const TOASTER_READY = "toopay:toaster-ready"

type Kind = "success" | "error"
type Options = { description?: string }

let sonner: Promise<typeof import("sonner")> | null = null

function loadToaster() {
  sonner ??= new Promise<void>((resolve) => {
    window.addEventListener(TOASTER_READY, () => resolve(), { once: true })
    window.dispatchEvent(new Event(TOASTER_REQUEST))
  }).then(() => import("sonner"))
  return sonner
}

export function notify(kind: Kind, title: string, options?: Options) {
  loadToaster()
    .then(({ toast }) => toast[kind](title, options))
    .catch(() => {
      // The chunk failed to load (offline). The action itself already happened; only the confirmation is lost.
      sonner = null
    })
}
