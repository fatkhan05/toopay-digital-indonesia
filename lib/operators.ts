export type OperatorId = "telkomsel" | "indosat" | "xl" | "axis" | "tri" | "smartfren" | "byu"

export type Operator = {
  id: OperatorId
  name: string
  /** Four-digit local prefixes, starting with 08. */
  prefixes: string[]
}

// Verify every prefix against current operator data before launch: operators open new
// prefixes over time, and by.U runs on Telkomsel's network, so 0851 may need re-checking.
export const OPERATORS: Operator[] = [
  { id: "telkomsel", name: "Telkomsel", prefixes: ["0811", "0812", "0813", "0821", "0822", "0823", "0852", "0853"] },
  { id: "byu", name: "by.U", prefixes: ["0851"] },
  { id: "indosat", name: "Indosat", prefixes: ["0814", "0815", "0816", "0855", "0856", "0857", "0858"] },
  { id: "xl", name: "XL", prefixes: ["0817", "0818", "0819", "0859", "0877", "0878"] },
  { id: "axis", name: "Axis", prefixes: ["0831", "0832", "0833", "0838"] },
  { id: "tri", name: "Tri", prefixes: ["0895", "0896", "0897", "0898", "0899"] },
  {
    id: "smartfren",
    name: "Smartfren",
    prefixes: ["0881", "0882", "0883", "0884", "0885", "0886", "0887", "0888", "0889"],
  },
]

export const PHONE_MIN_LENGTH = 10
export const PHONE_MAX_LENGTH = 13
const PREFIX_LENGTH = 4

const prefixMap = new Map<string, Operator>(
  OPERATORS.flatMap((operator) => operator.prefixes.map((prefix) => [prefix, operator] as const))
)

export function getOperator(id: string): Operator | undefined {
  return OPERATORS.find((operator) => operator.id === id)
}

/**
 * Converts "+62 812-3456-7890", "6281234567890", "81234567890" and "0812 3456 7890"
 * to the local form "081234567890". Anything that is not a digit is dropped.
 */
export function normalizePhone(input: string): string {
  const digits = input.replace(/\D/g, "")
  if (digits.startsWith("62")) return `0${digits.slice(2)}`
  if (digits.startsWith("8")) return `0${digits}`
  return digits
}

export function detectOperator(input: string): Operator | null {
  const normalized = normalizePhone(input)
  if (normalized.length < PREFIX_LENGTH) return null
  return prefixMap.get(normalized.slice(0, PREFIX_LENGTH)) ?? null
}

export type PhoneCheck = {
  normalized: string
  operator: Operator | null
  /** null when the number can be used. Messages tell the visitor how to fix the input. */
  error: string | null
  /** True while the visitor is still typing and an error would be premature. */
  incomplete: boolean
}

export function checkPhone(input: string): PhoneCheck {
  const normalized = normalizePhone(input)
  const operator = detectOperator(normalized)

  if (normalized.length === 0) {
    return { normalized, operator, error: "Masukkan nomor HP tujuan.", incomplete: true }
  }
  if (!normalized.startsWith("08")) {
    return { normalized, operator, error: "Nomor HP diawali 08 atau +62.", incomplete: false }
  }
  if (normalized.length < PREFIX_LENGTH) {
    return { normalized, operator, error: "Nomor HP minimal 10 digit.", incomplete: true }
  }
  if (!operator) {
    return {
      normalized,
      operator,
      error: `Awalan ${normalized.slice(0, PREFIX_LENGTH)} belum kami kenali. Periksa 4 digit pertama nomor HP.`,
      incomplete: false,
    }
  }
  if (normalized.length < PHONE_MIN_LENGTH) {
    return { normalized, operator, error: "Nomor HP minimal 10 digit.", incomplete: true }
  }
  if (normalized.length > PHONE_MAX_LENGTH) {
    return { normalized, operator, error: "Nomor HP maksimal 13 digit. Periksa lagi angkanya.", incomplete: false }
  }
  return { normalized, operator, error: null, incomplete: false }
}
