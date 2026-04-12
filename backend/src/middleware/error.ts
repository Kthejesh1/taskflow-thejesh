import type { NextFunction, Request, Response } from 'express'
import { HttpError } from '../errors.js'
import type { Logger } from 'pino'
import { sendSpecError, sendValidationError } from '../util/apiResponse.js'
import { isDatabaseError, mapDatabaseError } from '../util/mapDatabaseError.js'

const GENERIC_FAILURE =
  'Something went wrong while processing your request. Please try again.'

/** Last middleware: `HttpError`, mapped Postgres errors, or generic 500 + log. */
export function errorHandler(logger: Logger) {
  return (err: unknown, _req: Request, res: Response, _next: NextFunction): void => {
    if (err instanceof HttpError) {
      if (err.fields) {
        sendValidationError(res, err.status, err.message, err.fields)
        return
      }
      sendSpecError(res, err.status, err.message)
      return
    }
    if (isDatabaseError(err)) {
      const mapped = mapDatabaseError(err)
      if (mapped) {
        logger.warn({ err, pgCode: err.code }, 'database error')
        sendSpecError(res, mapped.status, mapped.message)
        return
      }
    }
    logger.error({ err }, 'unhandled error')
    sendSpecError(res, 500, GENERIC_FAILURE)
  }
}
