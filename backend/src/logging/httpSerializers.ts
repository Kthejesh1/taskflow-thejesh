import type { IncomingMessage, ServerResponse } from 'node:http'
import type { Request } from 'express'
import pino from 'pino'

function redactBody(body: unknown): unknown {
  if (body == null || typeof body !== 'object' || Array.isArray(body)) {
    return body
  }
  const o = { ...(body as Record<string, unknown>) }
  for (const key of Object.keys(o)) {
    if (/password|token|secret|authorization/i.test(key)) {
      o[key] = '[redacted]'
    }
  }
  return o
}

/** Slim `req` / `res` for pino-http — no headers, cookies, or full res headers. */
export const httpLogSerializers: NonNullable<pino.LoggerOptions['serializers']> = {
  req: (req: IncomingMessage) => {
    const r = req as Request
    const out: Record<string, unknown> = {
      id: r.id,
      method: r.method,
      url: r.originalUrl ?? r.url,
    }
    if (r.query && Object.keys(r.query).length > 0) {
      out.query = r.query
    }
    if (r.params && Object.keys(r.params).length > 0) {
      out.params = r.params
    }
    if (r.body !== undefined && r.body !== null) {
      if (
        typeof r.body === 'object' &&
        !Array.isArray(r.body) &&
        Object.keys(r.body).length === 0
      ) {
        // skip empty JSON object
      } else {
        out.body = redactBody(r.body)
      }
    }
    return out
  },
  res: (res: ServerResponse) => ({
    statusCode: res.statusCode,
  }),
  err: pino.stdSerializers.err,
}
