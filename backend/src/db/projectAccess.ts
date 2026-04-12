import { pool } from './pool.js'

/** User may see a project if they own it or are assignee on any task in that project. */
export async function canAccessProject(
  userId: string,
  projectId: string,
): Promise<boolean> {
  const r = await pool.query(
    `SELECT 1 FROM projects p
     WHERE p.id = $1
       AND (
         p.owner_id = $2
         OR EXISTS (
           SELECT 1 FROM tasks t
           WHERE t.project_id = p.id AND t.assignee_id = $2
         )
       )`,
    [projectId, userId],
  )
  return !!r.rowCount
}

export async function getProjectRow(
  projectId: string,
): Promise<{ id: string; name: string; description: string | null; owner_id: string; created_at: Date } | null> {
  const r = await pool.query<{
    id: string
    name: string
    description: string | null
    owner_id: string
    created_at: Date
  }>('SELECT id, name, description, owner_id, created_at FROM projects WHERE id = $1', [
    projectId,
  ])
  return r.rows[0] ?? null
}
