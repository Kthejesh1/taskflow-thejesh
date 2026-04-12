import type { DatabaseError } from 'pg'

export function isDatabaseError(err: unknown): err is DatabaseError {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    typeof (err as DatabaseError).code === 'string'
  )
}

/**
 * Maps common Postgres errors to a safe client message. Returns null if we should treat as unknown.
 */
export function mapDatabaseError(err: DatabaseError): { status: number; message: string } | null {
  const code = err.code
  const detail = (err.message || '').toLowerCase()

  switch (code) {
    case '22P02':
      if (detail.includes('uuid')) {
        return { status: 400, message: 'Invalid id format' }
      }
      if (detail.includes('date') || detail.includes('time')) {
        return { status: 400, message: 'Invalid date or time value' }
      }
      return { status: 400, message: 'Invalid value format' }
    case '22007':
    case '22008':
      return { status: 400, message: 'Invalid date or time value' }
    case '23503':
      return {
        status: 400,
        message: 'Invalid reference: related record does not exist',
      }
    case '23505':
      return { status: 409, message: 'This record already exists' }
    case '23514':
      return { status: 400, message: 'Value does not meet requirements' }
    case '23502':
      return { status: 400, message: 'A required value is missing' }
    default:
      return null
  }
}
