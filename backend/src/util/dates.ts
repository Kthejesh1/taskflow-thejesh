export function toIsoDate(d: unknown): string | null {
  if (d == null) return null
  if (d instanceof Date) return d.toISOString().slice(0, 10)
  const s = String(d)
  return s.length >= 10 ? s.slice(0, 10) : s
}

export function toIsoTimestamp(d: unknown): string {
  if (d instanceof Date) return d.toISOString()
  return new Date(String(d)).toISOString()
}
