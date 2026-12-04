export function parseProductId(input: string): number | null {
  const value = input.trim()
  const id = Number(value)

  return /^\d+$/.test(value) && Number.isSafeInteger(id) && id > 0 ? id : null
}
