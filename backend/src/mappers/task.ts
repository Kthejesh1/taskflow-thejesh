import { toIsoDate, toIsoTimestamp } from '../util/dates.js'

export type TaskRow = {
  id: string
  title: string
  description: string | null
  status: string
  priority: string
  project_id: string
  assignee_id: string | null
  due_date: unknown
  created_at: Date
  updated_at: Date
  created_by: string
  sort_rank: number
}

export function mapTaskRow(row: TaskRow): Record<string, unknown> {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    project_id: row.project_id,
    assignee_id: row.assignee_id,
    due_date: toIsoDate(row.due_date),
    created_at: toIsoTimestamp(row.created_at),
    updated_at: toIsoTimestamp(row.updated_at),
    created_by: row.created_by,
    sort_rank: row.sort_rank,
  }
}
