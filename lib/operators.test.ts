import { describe, expect, it } from "vitest"
import { OPERATORS, checkPhone, detectOperator, normalizePhone } from "./operators"

describe("normalizePhone", () => {
  it.each([
    ["081234567890", "081234567890"],
    ["+6281234567890", "081234567890"],
    ["6281234567890", "081234567890"],
    ["81234567890", "081234567890"],
    ["+62 812-3456-7890", "081234567890"],
    ["0812 3456 7890", "081234567890"],
    ["(0812) 3456.7890", "081234567890"],
  ])("normalises %s to %s", (input, expected) => {
    expect(normalizePhone(input)).toBe(expected)
  })

  it("returns an empty string for input without digits", () => {
    expect(normalizePhone(" - ")).toBe("")
  })
})

describe("detectOperator", () => {
  for (const operator of OPERATORS) {
    for (const prefix of operator.prefixes) {
      it(`detects ${operator.name} from ${prefix}`, () => {
        expect(detectOperator(`${prefix}12345678`)?.id).toBe(operator.id)
      })
    }
  }

  it("detects the operator from international input", () => {
    expect(detectOperator("+62 878 1234 5678")?.id).toBe("xl")
  })

  it("detects the operator as soon as four digits are typed", () => {
    expect(detectOperator("0812")?.id).toBe("telkomsel")
    expect(detectOperator("081")).toBeNull()
  })

  it("returns null for an unknown prefix", () => {
    expect(detectOperator("0800123456789")).toBeNull()
  })

  it("assigns every prefix to exactly one operator", () => {
    const prefixes = OPERATORS.flatMap((operator) => operator.prefixes)
    expect(new Set(prefixes).size).toBe(prefixes.length)
  })
})

describe("checkPhone", () => {
  it("accepts a valid number and returns the operator", () => {
    const result = checkPhone("0812-3456-7890")
    expect(result.error).toBeNull()
    expect(result.operator?.id).toBe("telkomsel")
    expect(result.normalized).toBe("081234567890")
  })

  it("accepts the minimum and maximum lengths", () => {
    expect(checkPhone("0812345678").error).toBeNull()
    expect(checkPhone("0812345678901").error).toBeNull()
  })

  it("flags a number that is too short as incomplete", () => {
    const result = checkPhone("081234567")
    expect(result.error).toBe("Nomor HP minimal 10 digit.")
    expect(result.incomplete).toBe(true)
    expect(result.operator?.id).toBe("telkomsel")
  })

  it("rejects a number that is too long", () => {
    const result = checkPhone("08123456789012")
    expect(result.error).toMatch(/maksimal 13 digit/)
    expect(result.incomplete).toBe(false)
  })

  it("explains an unknown prefix", () => {
    const result = checkPhone("0800123456789")
    expect(result.operator).toBeNull()
    expect(result.error).toMatch(/Awalan 0800 belum kami kenali/)
  })

  it("rejects numbers that are not mobile numbers", () => {
    expect(checkPhone("0215550123").error).toBe("Nomor HP diawali 08 atau +62.")
  })

  it("treats empty input as incomplete", () => {
    const result = checkPhone("")
    expect(result.incomplete).toBe(true)
    expect(result.operator).toBeNull()
  })
})
