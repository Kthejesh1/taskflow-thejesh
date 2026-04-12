import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { config } from '../config.js'
import { HttpError } from '../errors.js'

type JwtPayload = {
  user_id: string
  email: string
  sub?: string
}

/** Bearer JWT → `req.authUser`. Invalid/missing token becomes 401 via `HttpError`. */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const h = req.headers.authorization
  if (!h?.startsWith('Bearer ')) {
    next(new HttpError(401, 'unauthorized'))
    return
  }
  const token = h.slice(7).trim()
  if (!token) {
    next(new HttpError(401, 'unauthorized'))
    return
  }
  try {
    const payload = jwt.verify(token, config.jwtSecret) as JwtPayload
    if (!payload.user_id || !payload.email) {
      next(new HttpError(401, 'unauthorized'))
      return
    }
    req.authUser = { id: payload.user_id, email: payload.email }
    next()
  } catch {
    next(new HttpError(401, 'unauthorized'))
  }
}
