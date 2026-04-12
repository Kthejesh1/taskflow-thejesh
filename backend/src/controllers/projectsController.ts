import type { NextFunction, Request, Response } from 'express'
import { pool } from '../db/pool.js'
import { canAccessProject, getProjectRow } from '../db/projectAccess.js'
import { HttpError, validationError } from '../errors.js'
import {
  getProjectDescriptionValidationError,
  getProjectNameValidationError,
  PROJECT_NAME_DUPLICATE_MSG,
} from '../validation/project.js'
import { toIsoTimestamp } from '../util/dates.js'
import type { TaskRow } from '../mappers/task.js'
import { mapTaskRow } from '../mappers/task.js'
import { sendSuccess } from '../util/apiResponse.js'
import { requireUuid } from '../util/requireUuid.js'

export async function listProjects(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const uid = req.authUser!.id
    const r = await pool.query<{
      id: string
      name: string
      description: string | null
      owner_id: string
      created_at: Date
    }>(
      `SELECT DISTINCT p.id, p.name, p.description, p.owner_id, p.created_at
       FROM projects p
       LEFT JOIN tasks t ON t.project_id = p.id
       WHERE p.owner_id = $1 OR t.assignee_id = $1
       ORDER BY p.created_at DESC`,
      [uid],
    )
    sendSuccess(res, 200, 'Projects fetched successfully', {
      projects: r.rows.map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        owner_id: p.owner_id,
        created_at: toIsoTimestamp(p.created_at),
      })),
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
    sendSuccess(res, 201, 'Project created successfully', {
      id: p.id,
      name: p.name,
      description: p.description,
      owner_id: p.owner_id,
      created_at: toIsoTimestamp(p.created_at),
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
    const tasksR = await pool.query<TaskRow>(
      `SELECT id, title, description, status, priority, project_id, assignee_id, due_date,
              created_at, updated_at, created_by
       FROM tasks WHERE project_id = $1 ORDER BY created_at ASC`,
      [projectId],
    )
    sendSuccess(res, 200, 'Project fetched successfully', {
      id: p.id,
      name: p.name,
      description: p.description,
      owner_id: p.owner_id,
      created_at: toIsoTimestamp(p.created_at),
      tasks: tasksR.rows.map(mapTaskRow),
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
      sendSuccess(res, 200, 'Project updated successfully', {
        id: p.id,
        name: p.name,
        description: p.description,
        owner_id: p.owner_id,
        created_at: toIsoTimestamp(p.created_at),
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
    sendSuccess(res, 200, 'Project updated successfully', {
      id: row.id,
      name: row.name,
      description: row.description,
      owner_id: row.owner_id,
      created_at: toIsoTimestamp(row.created_at),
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
    sendSuccess(res, 200, 'Project deleted successfully', null)
  } catch (e) {
    next(e)
  }
}
