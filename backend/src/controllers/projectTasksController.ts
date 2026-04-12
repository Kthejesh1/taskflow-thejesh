import type { NextFunction, Request, Response } from 'express'
import { pool } from '../db/pool.js'
import { canAccessProject, getProjectRow } from '../db/projectAccess.js'
import { HttpError, validationError } from '../errors.js'
import type { TaskRow } from '../mappers/task.js'
import { mapTaskRow } from '../mappers/task.js'
import { sendSuccess } from '../util/apiResponse.js'
import { normalizeDueDateInput } from '../util/dueDateInput.js'
import { clampPageAndOffset, parsePaginationQuery } from '../util/pagination.js'
import { requireUuid } from '../util/requireUuid.js'

const STATUSES = new Set(['todo', 'in_progress', 'done'])
const PRIORITIES = new Set(['low', 'medium', 'high'])

const TASK_LIST_DEFAULT_LIMIT = 10
const TASK_LIST_MAX_LIMIT = 50

/**
 * Paginated tasks for a project with optional `status` / `assignee` filters.
 * `status_counts` counts by status for the assignee filter only (not the status filter), for tab badges.
 */
export async function listProjectTasks(
  req: Request<{ projectId: string }>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const uid = req.authUser!.id
    const projectId = req.params.projectId
    requireUuid(projectId, 'projectId')
    const p = await getProjectRow(projectId)
    if (!p) {
      throw new HttpError(404, 'not found')
    }
    if (!(await canAccessProject(uid, projectId))) {
      throw new HttpError(403, 'forbidden')
    }
    const status = req.query.status as string | undefined
    const assignee = req.query.assignee as string | undefined
    if (status != null && status !== '' && !STATUSES.has(status)) {
      throw validationError({ status: 'invalid' })
    }
    if (assignee != null && assignee !== '') {
      requireUuid(assignee, 'assignee')
    }

    const { requestedPage, limit } = parsePaginationQuery(
      req.query.page,
      req.query.limit,
      TASK_LIST_DEFAULT_LIMIT,
      TASK_LIST_MAX_LIMIT,
    )

    const filterParams: unknown[] = [projectId]
    let filterSql = 'project_id = $1'
    let fp = 2
    if (status) {
      filterSql += ` AND status = $${fp++}`
      filterParams.push(status)
    }
    if (assignee) {
      filterSql += ` AND assignee_id = $${fp++}`
      filterParams.push(assignee)
    }

    const countR = await pool.query<{ n: string }>(
      `SELECT COUNT(*)::text AS n FROM tasks WHERE ${filterSql}`,
      filterParams,
    )
    const total = parseInt(countR.rows[0]?.n ?? '0', 10) || 0
    const { page, offset } = clampPageAndOffset(requestedPage, total, limit)

    const listParams = [...filterParams, limit, offset]
    const limIdx = fp
    const offIdx = fp + 1
    const r = await pool.query<TaskRow>(
      `SELECT id, title, description, status, priority, project_id, assignee_id, due_date,
              created_at, updated_at, created_by, sort_rank
       FROM tasks WHERE ${filterSql}
       ORDER BY sort_rank ASC, created_at ASC, id ASC
       LIMIT $${limIdx} OFFSET $${offIdx}`,
      listParams,
    )

    const countBase: unknown[] = [projectId]
    let countBaseSql = 'project_id = $1'
    let cb = 2
    if (assignee) {
      countBaseSql += ` AND assignee_id = $${cb++}`
      countBase.push(assignee)
    }
    const statusAgg = await pool.query<{ status: string; c: string }>(
      `SELECT status::text, COUNT(*)::text AS c FROM tasks WHERE ${countBaseSql} GROUP BY status`,
      countBase,
    )
    const status_counts: Record<string, number> = {
      todo: 0,
      in_progress: 0,
      done: 0,
    }
    for (const row of statusAgg.rows) {
      if (row.status in status_counts) {
        status_counts[row.status] = parseInt(row.c, 10) || 0
      }
    }

    sendSuccess(res, 200, 'Tasks fetched successfully', {
      tasks: r.rows.map(mapTaskRow),
      total,
      page,
      limit,
      status_counts,
    })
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
    requireUuid(projectId, 'projectId')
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
    if (!body.title?.trim()) fields.title = 'Title is required'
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
      requireUuid(assigneeId, 'assignee_id')
      const u = await pool.query('SELECT 1 FROM users WHERE id = $1', [assigneeId])
      if (!u.rowCount) {
        throw validationError({ assignee_id: 'invalid user' })
      }
    }
    const dueDate = normalizeDueDateInput(body.due_date)
    const rankR = await pool.query<{ m: string }>(
      `SELECT COALESCE(MAX(sort_rank), 0)::text AS m
       FROM tasks WHERE project_id = $1 AND status = $2::task_status`,
      [projectId, initialStatus],
    )
    const nextRank = (parseFloat(rankR.rows[0]?.m ?? '0') || 0) + 1000
    const ins = await pool.query<TaskRow>(
      `INSERT INTO tasks (
         title, description, status, priority, project_id, assignee_id, due_date, created_by, sort_rank
       ) VALUES ($1, $2, $3::task_status, $4::task_priority, $5, $6, $7, $8, $9)
       RETURNING id, title, description, status, priority, project_id, assignee_id, due_date,
                 created_at, updated_at, created_by, sort_rank`,
      [
        body.title!.trim(),
        description,
        initialStatus,
        priority,
        projectId,
        assigneeId,
        dueDate,
        uid,
        nextRank,
      ],
    )
    sendSuccess(res, 201, 'Task created successfully', mapTaskRow(ins.rows[0]))
  } catch (e) {
    next(e)
  }
}
