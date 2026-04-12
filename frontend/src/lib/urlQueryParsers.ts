import type { TaskStatus } from '../mock/types'

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

const TASK_TAB_STATUSES: TaskStatus[] = ['todo', 'in_progress', 'done']

/** `assignee` query must look like a UUID or it is ignored (treated as “anyone”). */
export function parseAssigneeFromQuery(raw: string | null): string {
  if (!raw?.trim()) return ''
  const s = raw.trim()
  return UUID_RE.test(s) ? s : ''
}

export function parsePageFromQuery(raw: string | null, fallback = 1): number {
  const n = parseInt(raw ?? '', 10)
  return Number.isFinite(n) && n >= 1 ? n : fallback
}

export function parseRowsPerPageFromQuery<T extends readonly number[]>(
  raw: string | null,
  allowed: T,
  fallback: T[number],
): T[number] {
  const n = parseInt(raw ?? '', 10)
  return (allowed as readonly number[]).includes(n) ? (n as T[number]) : fallback
}

/** Empty / `all` → no status filter in the dropdown; otherwise a known task status. */
export function parseTaskStatusFilterFromQuery(raw: string | null): TaskStatus | '' {
  if (!raw || raw === 'all') return ''
  if ((TASK_TAB_STATUSES as readonly string[]).includes(raw)) {
    return raw as TaskStatus
  }
  return ''
}

/** Tab index from `tab=todo|in_progress|done` (used when status filter is “all”). */
export function parseTaskTabFromQuery(raw: string | null): number {
  if (!raw) return 0
  const i = (TASK_TAB_STATUSES as readonly string[]).indexOf(raw)
  return i >= 0 ? i : 0
}

/** Drop query keys that match defaults so shareable URLs stay short. */
export function pruneProjectsListQueryParams(
  params: URLSearchParams,
  defaultLimit: number,
): void {
  if (params.get('page') === '1') params.delete('page')
  if (params.get('limit') === String(defaultLimit)) params.delete('limit')
}

/** Task filters: `tab` only kept when status filter is “all”; default tab omits `tab`. */
export function pruneTaskListQueryParams(
  params: URLSearchParams,
  defaultLimit: number,
): void {
  if (params.get('page') === '1') params.delete('page')
  if (params.get('limit') === String(defaultLimit)) params.delete('limit')
  const st = params.get('status')
  if (!st || st === 'all') {
    params.delete('status')
    const tab = params.get('tab')
    if (!tab || tab === 'todo') params.delete('tab')
  } else {
    params.delete('tab')
  }
  if (!params.get('assignee')) params.delete('assignee')
}
