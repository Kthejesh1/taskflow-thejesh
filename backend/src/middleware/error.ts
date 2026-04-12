import type { NextFunction, Request, Response } from 'express'
import { HttpError } from '../errors.js'
import type { Logger } from 'pino'

export function errorHandler(logger: Logger) {
  return (err: unknown, _req: Request, res: Response, _next: NextFunction): void => {
    if (err instanceof HttpError) {
      if (err.fields) {
        res.status(err.status).json({ error: err.message, fields: err.fields })
        return
      }
      res.status(err.status).json({ error: err.message })
      return
    }
    logger.error({ err }, 'unhandled error')
    res.status(500).json({ error: 'internal server error' })
  }
}
