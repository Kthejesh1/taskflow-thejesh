import type { DragEvent } from 'react'
import type { Project, Task, TaskStatus } from '../../mock/types'
import type { UserPublic } from '../../mock/types'

export const ALL = ''
export const TASK_ROWS_PER_PAGE_OPTIONS = [10, 20, 30] as const
export const DEFAULT_TASK_ROWS_PER_PAGE = TASK_ROWS_PER_PAGE_OPTIONS[0]

/** Native DnD payload (HTML5); keep in sync with drag handlers on the page. */
export const DND_TASK_ID_TYPE = 'text/plain'

export const STATUSES: TaskStatus[] = ['todo', 'in_progress', 'done']

const STATUS_ORDER: Record<TaskStatus, number> = {
  todo: 0,
  in_progress: 1,
  done: 2,
}

/** Matches API: project owner or task creator may DELETE /tasks/:id. */
export function userCanDeleteTask(
  project: Project | null,
  task: Task,
  userId: string | undefined,
): boolean {
  if (!userId || !project) return false
  return project.owner_id === userId || task.created_by === userId
}

export function taskAssigneeLabel(
  assigneeId: string | null,
  users: UserPublic[],
  currentUserId: string | undefined,
): string {
  if (!assigneeId) return '—'
  const u = users.find((x) => x.id === assigneeId)
  if (!u) return '—'
  if (currentUserId && u.id === currentUserId) return `${u.name} (you)`
  return u.name
}

export function sortTasksForView(rows: Task[]): Task[] {
  return [...rows].sort((a, b) => {
    const sd = STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
    if (sd !== 0) return sd
    if (a.sort_rank !== b.sort_rank) return a.sort_rank - b.sort_rank
    if (a.created_at < b.created_at) return -1
    if (a.created_at > b.created_at) return 1
    return a.id.localeCompare(b.id)
  })
}

function rankBetween(prev: Task | undefined, next: Task | undefined): number {
  const pr = prev?.sort_rank
  const nr = next?.sort_rank
  if (pr === undefined && nr === undefined) return 0
  if (pr === undefined) return nr! - 1000
  if (nr === undefined) return pr + 1000
  const gap = nr - pr
  if (gap > 1e-9) return pr + gap / 2
  return pr + 1
}

export function computeReorderRank(
  taskList: Task[],
  draggedId: string,
  targetId: string,
  place: 'before' | 'after',
): number | null {
  const dragged = taskList.find((t) => t.id === draggedId)
  const target = taskList.find((t) => t.id === targetId)
  if (!dragged || !target || dragged.status !== target.status) return null

  const sameStatus = taskList.filter((t) => t.status === dragged.status)
  const ordered = sameStatus.filter((t) => t.id !== draggedId)
  const tIdx = ordered.findIndex((t) => t.id === targetId)
  if (tIdx < 0) return null

  let prev: Task | undefined
  let next: Task | undefined
  if (place === 'before') {
    prev = tIdx > 0 ? ordered[tIdx - 1] : undefined
    next = ordered[tIdx]
  } else {
    prev = ordered[tIdx]
    next = tIdx + 1 < ordered.length ? ordered[tIdx + 1] : undefined
  }
  return rankBetween(prev, next)
}

export function inferDropPlace(e: DragEvent, el: HTMLElement): 'before' | 'after' {
  const rect = el.getBoundingClientRect()
  return e.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
}
