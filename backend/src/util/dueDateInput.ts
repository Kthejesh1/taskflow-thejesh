import { validationError } from '../errors.js'

/** Returns `YYYY-MM-DD` or `null`. Rejects invalid format or impossible dates before Postgres sees them. */
export function normalizeDueDateInput(value: unknown): string | null {
  if (value == null || value === '') {
    return null
  }
  const s = String(value).trim()
  if (s === '') {
    return null
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    throw validationError({ due_date: 'use YYYY-MM-DD format' })
  }
  const [y, m, d] = s.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    throw validationError({ due_date: 'invalid calendar date' })
  }
  return s
}
