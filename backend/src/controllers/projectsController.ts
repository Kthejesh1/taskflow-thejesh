import type { NextFunction, Request, Response } from 'express'
import { pool } from '../db/pool.js'
import { canAccessProject, getProjectRow } from '../db/projectAccess.js'
import { HttpError, validationError } from '../errors.js'
import {
  getProjectDescriptionValidationError,
  getProjectNameValidationError,
  PROJECT_NAME_DUPLICATE_MSG,
} from '../validation/project.js'
import type { TaskRow } from '../mappers/task.js'
import { mapTaskRow } from '../mappers/task.js'
import { toIsoTimestamp } from '../util/dates.js'
import { sendSuccess } from '../util/apiResponse.js'
import { clampPageAndOffset, parsePaginationQuery } from '../util/pagination.js'
import { requireUuid } from '../util/requireUuid.js'

async function ownerDisplayName(ownerId: string): Promise<string> {
  const r = await pool.query<{ name: string }>('SELECT name FROM users WHERE id = $1', [
    ownerId,
  ])
  return r.rows[0]?.name ?? 'Unknown'
}

const PROJECT_LIST_DEFAULT_LIMIT = 10
const PROJECT_LIST_MAX_LIMIT = 50

/** Paginated projects visible to the user (owner or assignee on any task in the project). */
export async function listProjects(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const uid = req.authUser!.id
    const { requestedPage, limit } = parsePaginationQuery(
      req.query.page,
      req.query.limit,
      PROJECT_LIST_DEFAULT_LIMIT,
      PROJECT_LIST_MAX_LIMIT,
    )

    const countR = await pool.query<{ n: string }>(
      `SELECT COUNT(*)::text AS n FROM (
         SELECT DISTINCT p.id
         FROM projects p
         LEFT JOIN tasks t ON t.project_id = p.id
         WHERE p.owner_id = $1 OR t.assignee_id = $1
       ) x`,
      [uid],
    )
    const total = parseInt(countR.rows[0]?.n ?? '0', 10) || 0
    const { page, offset } = clampPageAndOffset(requestedPage, total, limit)

    const r = await pool.query<{
      id: string
      name: string
      description: string | null
      owner_id: string
      created_at: Date
      owner_name: string
    }>(
      `WITH visible_ids AS (
         SELECT DISTINCT p.id, p.created_at
         FROM projects p
         LEFT JOIN tasks t ON t.project_id = p.id
         WHERE p.owner_id = $1 OR t.assignee_id = $1
       ),
       page_ids AS (
         SELECT id FROM visible_ids ORDER BY created_at DESC LIMIT $2 OFFSET $3
       )
       SELECT p.id, p.name, p.description, p.owner_id, p.created_at, u.name AS owner_name
       FROM page_ids o
       JOIN projects p ON p.id = o.id
       JOIN users u ON u.id = p.owner_id
       ORDER BY p.created_at DESC`,
      [uid, limit, offset],
    )
    sendSuccess(res, 200, 'Projects fetched successfully', {
      projects: r.rows.map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        owner_id: p.owner_id,
        created_at: toIsoTimestamp(p.created_at),
        owner_name: p.owner_name,
      })),
      total,
      page,
      limit,
    })
  } catch (e) {
    next(e)
  }
}

export async function createProject(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const uid = req.authUser!.id
    const body = req.body as { name?: string; description?: string }
    const nameTrimmed = (body.name ?? '').trim()
    const fields: Record<string, string> = {}
    const nameErr = getProjectNameValidationError(nameTrimmed)
    if (nameErr) fields.name = nameErr
    else {
      const dup = await pool.query(
        `SELECT 1 FROM projects WHERE owner_id = $1 AND lower(name) = lower($2)`,
        [uid, nameTrimmed],
      )
      if (dup.rowCount) fields.name = PROJECT_NAME_DUPLICATE_MSG
    }
    const descErr = getProjectDescriptionValidationError(body.description ?? '')
    if (descErr) fields.description = descErr
    if (Object.keys(fields).length) {
      throw validationError(fields)
    }
    const description =
      body.description == null || body.description === ''
        ? null
        : String(body.description).trim() || null
    const ins = await pool.query<{
      id: string
      name: string
      description: string | null
      owner_id: string
      created_at: Date
    }>(
      `INSERT INTO projects (name, description, owner_id)
       VALUES ($1, $2, $3)
       RETURNING id, name, description, owner_id, created_at`,
      [nameTrimmed, description, uid],
    )
    const p = ins.rows[0]
    const owner_name = await ownerDisplayName(uid)
    sendSuccess(res, 201, 'Project created successfully', {
      id: p.id,
      name: p.name,
      description: p.description,
      owner_id: p.owner_id,
      created_at: toIsoTimestamp(p.created_at),
      owner_name,
    })
  } catch (e) {
    next(e)
  }
}

export async function getProject(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const uid = req.authUser!.id
    const projectId = req.params.id
    requireUuid(projectId, 'id')
    const p = await getProjectRow(projectId)
    if (!p) {
      throw new HttpError(404, 'not found')
    }
    if (!(await canAccessProject(uid, projectId))) {
      throw new HttpError(403, 'forbidden')
    }
    const owner_name = await ownerDisplayName(p.owner_id)
    const tasksR = await pool.query<TaskRow>(
      `SELECT id, title, description, status, priority, project_id, assignee_id, due_date,
              created_at, updated_at, created_by, sort_rank
       FROM tasks WHERE project_id = $1
       ORDER BY status ASC, sort_rank ASC, created_at ASC, id ASC`,
      [projectId],
    )
    const tasks = tasksR.rows.map((row) => mapTaskRow(row))
    sendSuccess(res, 200, 'Project fetched successfully', {
      id: p.id,
      name: p.name,
      description: p.description,
      owner_id: p.owner_id,
      created_at: toIsoTimestamp(p.created_at),
      owner_name,
      tasks,
    })
  } catch (e) {
    next(e)
  }
}

export async function updateProject(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const uid = req.authUser!.id
    const projectId = req.params.id
    requireUuid(projectId, 'id')
    const p = await getProjectRow(projectId)
    if (!p) {
      throw new HttpError(404, 'not found')
    }
    if (p.owner_id !== uid) {
      throw new HttpError(403, 'forbidden')
    }
    const body = req.body as { name?: string; description?: string | null }
    const fields: Record<string, string> = {}
    let nameTrimmed: string | undefined
    if (body.name !== undefined) {
      nameTrimmed = body.name.trim()
      const nameErr = getProjectNameValidationError(nameTrimmed)
      if (nameErr) fields.name = nameErr
      else {
        const dup = await pool.query(
          `SELECT 1 FROM projects WHERE owner_id = $1 AND lower(name) = lower($2) AND id <> $3`,
          [uid, nameTrimmed, projectId],
        )
        if (dup.rowCount) fields.name = PROJECT_NAME_DUPLICATE_MSG
      }
    }
    if (body.description !== undefined && body.description !== null) {
      const descErr = getProjectDescriptionValidationError(String(body.description))
      if (descErr) fields.description = descErr
    }
    if (Object.keys(fields).length) {
      throw validationError(fields)
    }
    const updates: string[] = []
    const vals: unknown[] = []
    let i = 1
    if (nameTrimmed !== undefined) {
      updates.push(`name = $${i++}`)
      vals.push(nameTrimmed)
    }
    if (body.description !== undefined) {
      const desc =
        body.description === '' || body.description == null
          ? null
          : String(body.description).trim() || null
      updates.push(`description = $${i++}`)
      vals.push(desc)
    }
    if (!updates.length) {
      const owner_name = await ownerDisplayName(p.owner_id)
      sendSuccess(res, 200, 'Project updated successfully', {
        id: p.id,
        name: p.name,
        description: p.description,
        owner_id: p.owner_id,
        created_at: toIsoTimestamp(p.created_at),
        owner_name,
      })
      return
    }
    vals.push(projectId)
    const upd = await pool.query<{
      id: string
      name: string
      description: string | null
      owner_id: string
      created_at: Date
    }>(
      `UPDATE projects SET ${updates.join(', ')} WHERE id = $${i} RETURNING id, name, description, owner_id, created_at`,
      vals,
    )
    const row = upd.rows[0]
    const owner_name = await ownerDisplayName(row.owner_id)
    sendSuccess(res, 200, 'Project updated successfully', {
      id: row.id,
      name: row.name,
      description: row.description,
      owner_id: row.owner_id,
      created_at: toIsoTimestamp(row.created_at),
      owner_name,
    })
  } catch (e) {
    next(e)
  }
}

export async function deleteProject(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const uid = req.authUser!.id
    const projectId = req.params.id
    requireUuid(projectId, 'id')
    const p = await getProjectRow(projectId)
    if (!p) {
      throw new HttpError(404, 'not found')
    }
    if (p.owner_id !== uid) {
      throw new HttpError(403, 'forbidden')
    }
    await pool.query('DELETE FROM projects WHERE id = $1', [projectId])
    res.status(204).end()
  } catch (e) {
    next(e)
  }
}
