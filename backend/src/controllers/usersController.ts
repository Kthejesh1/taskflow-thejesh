import type { NextFunction, Request, Response } from 'express'
import { pool } from '../db/pool.js'
import { toIsoTimestamp } from '../util/dates.js'
import { sendSuccess } from '../util/apiResponse.js'

export async function listUsers(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const r = await pool.query<{
      id: string
      name: string
      email: string
      created_at: Date
    }>(
      `SELECT id, name, email, created_at FROM users ORDER BY name ASC`,
    )
    sendSuccess(res, 200, 'Users fetched successfully', {
      users: r.rows.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        created_at: toIsoTimestamp(u.created_at),
      })),
    })
  } catch (e) {
    next(e)
  }
}
