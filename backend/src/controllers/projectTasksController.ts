import type { NextFunction, Request, Response } from 'express'
import { pool } from '../db/pool.js'
import { canAccessProject, getProjectRow } from '../db/projectAccess.js'
import { HttpError, validationError } from '../errors.js'
import type { TaskRow } from '../mappers/task.js'
import { mapTaskRow } from '../mappers/task.js'

const STATUSES = new Set(['todo', 'in_progress', 'done'])
const PRIORITIES = new Set(['low', 'medium', 'high'])

export async function listProjectTasks(
  req: Request<{ projectId: string }>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const uid = req.authUser!.id
    const projectId = req.params.projectId
    const p = await getProjectRow(projectId)
    if (!p) {
      throw new HttpError(404, 'not found')
    }
    if (!(await canAccessProject(uid, projectId))) {
      throw new HttpError(403, 'forbidden')
    }
    const status = req.query.status as string | undefined
    const assignee = req.query.assignee as string | undefined
    const params: unknown[] = [projectId]
    let sql = `SELECT id, title, description, status, priority, project_id, assignee_id, due_date,
                      created_at, updated_at, created_by
               FROM tasks WHERE project_id = $1`
    let i = 2
    if (status) {
      sql += ` AND status = $${i++}`
      params.push(status)
    }
    if (assignee) {
      sql += ` AND assignee_id = $${i++}`
      params.push(assignee)
    }
    sql += ' ORDER BY created_at ASC'
    const r = await pool.query<TaskRow>(sql, params)
    res.json({ tasks: r.rows.map(mapTaskRow) })
  } catch (e) {
    next(e)
  }
}

export async function createProjectTask(
  req: Request<{ projectId: string }>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const uid = req.authUser!.id
    const projectId = req.params.projectId
    const p = await getProjectRow(projectId)
    if (!p) {
      throw new HttpError(404, 'not found')
    }
    if (!(await canAccessProject(uid, projectId))) {
      throw new HttpError(403, 'forbidden')
    }
    const body = req.body as {
      title?: string
      description?: string
      status?: string
      priority?: string
      assignee_id?: string | null
      due_date?: string | null
    }
    const fields: Record<string, string> = {}
    if (!body.title?.trim()) fields.title = 'is required'
    if (Object.keys(fields).length) {
      throw validationError(fields)
    }
    const initialStatus =
      body.status && STATUSES.has(body.status) ? body.status : 'todo'
    const priority =
      body.priority && PRIORITIES.has(body.priority) ? body.priority : 'medium'
    const description =
      body.description == null || body.description === ''
        ? null
        : String(body.description)
    let assigneeId: string | null = body.assignee_id ?? null
    if (assigneeId === '') assigneeId = null
    if (assigneeId != null) {
      const u = await pool.query('SELECT 1 FROM users WHERE id = $1', [assigneeId])
      if (!u.rowCount) {
        throw validationError({ assignee_id: 'invalid user' })
      }
    }
    const dueDate = body.due_date ?? null
    const ins = await pool.query<TaskRow>(
      `INSERT INTO tasks (
         title, description, status, priority, project_id, assignee_id, due_date, created_by
       ) VALUES ($1, $2, $3::task_status, $4::task_priority, $5, $6, $7, $8)
       RETURNING id, title, description, status, priority, project_id, assignee_id, due_date,
                 created_at, updated_at, created_by`,
      [
        body.title!.trim(),
        description,
        initialStatus,
        priority,
        projectId,
        assigneeId,
        dueDate,
        uid,
      ],
    )
    res.status(201).json(mapTaskRow(ins.rows[0]))
  } catch (e) {
    next(e)
  }
}
