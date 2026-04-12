import type { NextFunction, Request, Response } from 'express'
import { pool } from '../db/pool.js'
import { canAccessProject } from '../db/projectAccess.js'
import { HttpError, validationError } from '../errors.js'
import type { TaskRow } from '../mappers/task.js'
import { mapTaskRow } from '../mappers/task.js'
import { sendSuccess } from '../util/apiResponse.js'
import { normalizeDueDateInput } from '../util/dueDateInput.js'
import { requireUuid } from '../util/requireUuid.js'

const STATUSES = new Set(['todo', 'in_progress', 'done'])
const PRIORITIES = new Set(['low', 'medium', 'high'])

export async function updateTask(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const uid = req.authUser!.id
    const taskId = req.params.id
    requireUuid(taskId, 'id')
    const cur = await pool.query<
      TaskRow & {
        owner_id: string
      }
    >(
      `SELECT t.id, t.title, t.description, t.status, t.priority, t.project_id, t.assignee_id,
              t.due_date, t.created_at, t.updated_at, t.created_by, t.sort_rank, p.owner_id
       FROM tasks t
       JOIN projects p ON p.id = t.project_id
       WHERE t.id = $1`,
      [taskId],
    )
    const row = cur.rows[0]
    if (!row) {
      throw new HttpError(404, 'not found')
    }
    if (!(await canAccessProject(uid, row.project_id))) {
      throw new HttpError(403, 'forbidden')
    }
    const body = req.body as Partial<{
      title: string
      description: string | null
      status: string
      priority: string
      assignee_id: string | null
      due_date: string | null
      sort_rank: number
    }>
    const fields: Record<string, string> = {}
    if (body.title !== undefined && !String(body.title).trim()) {
      fields.title = 'Title is required'
    }
    if (body.status !== undefined && !STATUSES.has(body.status)) {
      fields.status = 'invalid'
    }
    if (body.priority !== undefined && !PRIORITIES.has(body.priority)) {
      fields.priority = 'invalid'
    }
    if (body.assignee_id != null && body.assignee_id !== '') {
      requireUuid(body.assignee_id, 'assignee_id')
      const u = await pool.query('SELECT 1 FROM users WHERE id = $1', [body.assignee_id])
      if (!u.rowCount) {
        fields.assignee_id = 'invalid user'
      }
    }
    if (body.sort_rank !== undefined) {
      if (typeof body.sort_rank !== 'number' || !Number.isFinite(body.sort_rank)) {
        fields.sort_rank = 'invalid'
      }
    }
    if (Object.keys(fields).length) {
      throw validationError(fields)
    }

    let statusAppendRank: number | null = null
    if (
      body.status !== undefined &&
      body.status !== row.status &&
      body.sort_rank === undefined
    ) {
      const rankR = await pool.query<{ m: string }>(
        `SELECT COALESCE(MAX(sort_rank), 0)::text AS m
         FROM tasks WHERE project_id = $1 AND status = $2::task_status`,
        [row.project_id, body.status],
      )
      statusAppendRank = (parseFloat(rankR.rows[0]?.m ?? '0') || 0) + 1000
    }

    const updates: string[] = []
    const vals: unknown[] = []
    let i = 1
    if (body.title !== undefined) {
      updates.push(`title = $${i++}`)
      vals.push(String(body.title).trim())
    }
    if (body.description !== undefined) {
      updates.push(`description = $${i++}`)
      vals.push(
        body.description === '' || body.description == null
          ? null
          : String(body.description),
      )
    }
    if (body.status !== undefined) {
      updates.push(`status = $${i++}::task_status`)
      vals.push(body.status)
    }
    if (statusAppendRank != null) {
      updates.push(`sort_rank = $${i++}`)
      vals.push(statusAppendRank)
    }
    if (body.priority !== undefined) {
      updates.push(`priority = $${i++}::task_priority`)
      vals.push(body.priority)
    }
    if (body.assignee_id !== undefined) {
      updates.push(`assignee_id = $${i++}`)
      vals.push(body.assignee_id === '' ? null : body.assignee_id)
    }
    if (body.due_date !== undefined) {
      updates.push(`due_date = $${i++}`)
      vals.push(normalizeDueDateInput(body.due_date))
    }
    if (body.sort_rank !== undefined) {
      updates.push(`sort_rank = $${i++}`)
      vals.push(body.sort_rank)
    }
    if (!updates.length) {
      const full = await pool.query<TaskRow>(
        `SELECT id, title, description, status, priority, project_id, assignee_id, due_date,
                created_at, updated_at, created_by, sort_rank
         FROM tasks WHERE id = $1`,
        [taskId],
      )
      sendSuccess(res, 200, 'Task updated successfully', mapTaskRow(full.rows[0]))
      return
    }
    updates.push(`updated_at = now()`)
    vals.push(taskId)
    const idParam = vals.length
    const upd = await pool.query<TaskRow>(
      `UPDATE tasks SET ${updates.join(', ')} WHERE id = $${idParam}
       RETURNING id, title, description, status, priority, project_id, assignee_id, due_date,
                 created_at, updated_at, created_by, sort_rank`,
      vals,
    )
    sendSuccess(res, 200, 'Task updated successfully', mapTaskRow(upd.rows[0]))
  } catch (e) {
    next(e)
  }
}

export async function deleteTask(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const uid = req.authUser!.id
    const taskId = req.params.id
    requireUuid(taskId, 'id')
    const cur = await pool.query<{ project_id: string; created_by: string; owner_id: string }>(
      `SELECT t.project_id, t.created_by, p.owner_id
       FROM tasks t
       JOIN projects p ON p.id = t.project_id
       WHERE t.id = $1`,
      [taskId],
    )
    const row = cur.rows[0]
    if (!row) {
      throw new HttpError(404, 'not found')
    }
    const owner = row.owner_id === uid
    const creator = row.created_by === uid
    if (!owner && !creator) {
      throw new HttpError(403, 'forbidden')
    }
    await pool.query('DELETE FROM tasks WHERE id = $1', [taskId])
    res.status(204).end()
  } catch (e) {
    next(e)
  }
}
