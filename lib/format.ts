const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
})

/** 10850 -> "Rp 10.850" (with a non-breaking space so the amount never wraps). */
export function formatRupiah(amount: number): string {
  return rupiah.format(amount)
}

/** 10000 -> "10rb", 1000000 -> "1jt": compact labels for denomination cards. */
export function formatNominalShort(amount: number): string {
  if (amount >= 1_000_000 && amount % 1_000_000 === 0) return `${amount / 1_000_000}jt`
  if (amount >= 1_000 && amount % 1_000 === 0) return `${amount / 1_000}rb`
  return new Intl.NumberFormat("id-ID").format(amount)
}

/** "081234567890" -> "0812-3456-7890". */
export function formatPhone(normalized: string): string {
  return normalized.replace(/^(\d{4})(\d{4})(\d+)$/, "$1-$2-$3")
}

/** Groups long customer numbers in fours so they are easier to compare with a bill. */
export function formatCustomerNumber(value: string): string {
  return value.replace(/(\d{4})(?=\d)/g, "$1 ")
}

const dateTime = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
})
const time = new Intl.DateTimeFormat("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })

/** "18 Des 2026, 16.05 WIB". Fixed to Jakarta time so server and browser render the same text. */
export function formatDateTime(iso: string): string {
  return `${dateTime.format(new Date(iso))} WIB`
}

/** "16.20 WIB" */
export function formatTime(iso: string): string {
  return `${time.format(new Date(iso))} WIB`
}

/** 754000 ms -> "12:34" */
export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
}

const date = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" })

/** "31 Desember 2026", in Jakarta time. */
export function formatDate(iso: string): string {
  return date.format(new Date(iso))
}
