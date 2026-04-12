/** Typed HTTP failure for handlers; optional `fields` triggers validation-shaped JSON in the error middleware. */
export class HttpError extends Error {
  status: number
  fields?: Record<string, string>

  constructor(status: number, message: string, fields?: Record<string, string>) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    this.fields = fields
  }
}

export function validationError(fields: Record<string, string>): HttpError {
  return new HttpError(400, 'validation failed', fields)
}
