import type { NextFunction, Request, Response } from 'express'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { config } from '../config.js'
import { HttpError, validationError } from '../errors.js'
import { pool } from '../db/pool.js'
import { sendSuccess } from '../util/apiResponse.js'

/** JWT payload fields must stay in sync with `middleware/auth.ts` (`user_id`, `email`). */
function signToken(userId: string, email: string): string {
  return jwt.sign(
    { user_id: userId, email, sub: userId },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn },
  )
}

export async function register(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = req.body as { name?: string; email?: string; password?: string }
    const fields: Record<string, string> = {}
    const name = (body.name ?? '').trim()
    const email = (body.email ?? '').trim().toLowerCase()
    const password = body.password ?? ''
    if (!name) fields.name = 'Name is required'
    if (!email) fields.email = 'Email is required'
    if (!password) fields.password = 'Password is required'
    if (Object.keys(fields).length) {
      throw validationError(fields)
    }
    const dup = await pool.query('SELECT 1 FROM users WHERE lower(email) = lower($1)', [
      email,
    ])
    if (dup.rowCount) {
      throw validationError({ email: 'already registered' })
    }
    const hash = await bcrypt.hash(password, config.bcryptRounds)
    const ins = await pool.query<{ id: string; name: string; email: string }>(
      `INSERT INTO users (name, email, password)
       VALUES ($1, $2, $3)
       RETURNING id, name, email`,
      [name, email, hash],
    )
    const user = ins.rows[0]
    const token = signToken(user.id, user.email)
    sendSuccess(res, 201, 'Registration successful', {
      token,
      user: { id: user.id, name: user.name, email: user.email },
    })
  } catch (e) {
    next(e)
  }
}

export async function login(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const body = req.body as { email?: string; password?: string }
    const fields: Record<string, string> = {}
    const email = (body.email ?? '').trim().toLowerCase()
    const password = body.password ?? ''
    if (!email) fields.email = 'Email is required'
    if (!password) fields.password = 'Password is required'
    if (Object.keys(fields).length) {
      throw validationError(fields)
    }
    const q = await pool.query<{
      id: string
      name: string
      email: string
      password: string
    }>('SELECT id, name, email, password FROM users WHERE lower(email) = lower($1)', [
      email,
    ])
    const user = q.rows[0]
    if (!user) {
      throw new HttpError(401, 'unauthorized')
    }
    const ok = await bcrypt.compare(password, user.password)
    if (!ok) {
      throw new HttpError(401, 'unauthorized')
    }
    const token = signToken(user.id, user.email)
    sendSuccess(res, 200, 'Login successful', {
      token,
      user: { id: user.id, name: user.name, email: user.email },
    })
  } catch (e) {
    next(e)
  }
}
