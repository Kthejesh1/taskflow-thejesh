import { useCallback, useEffect, useMemo, useState, type DragEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import styled from 'styled-components'
import { Button } from '../libs/ui/Button'
import { Select } from '../libs/ui/Select'
import { Label } from '../libs/ui/Input'
import { Card, CardBody } from '../libs/ui/Card'
import { Alert } from '../libs/ui/Alert'
import { SkeletonBar } from '../libs/ui/Skeleton'
import { TaskTableSkeletonRows } from '../components/TaskTableSkeletonRows'
import { PageTitle, Subtitle } from '../libs/layout/PageTitle'
import { Row } from '../libs/layout/Stack'
import { useAuth } from '../context/AuthContext'
import {
  ApiError,
  deleteTaskApi,
  getProjectApi,
  listProjectTasksApi,
  listUsersApi,
  updateTaskApi,
} from '../api/apiService'
import type { Project, Task, TaskStatus } from '../mock/types'
import type { UserPublic } from '../mock/types'
import { TaskDeleteModal } from '../components/TaskDeleteModal'
import { TaskFormModal } from '../components/TaskFormModal'
import { PaginationBar } from '../libs/ui/PaginationBar'
import {
  parseAssigneeFromQuery,
  parsePageFromQuery,
  parseRowsPerPageFromQuery,
  parseTaskStatusFilterFromQuery,
  parseTaskTabFromQuery,
  pruneTaskListQueryParams,
} from '../lib/urlQueryParsers'
import { mediaQuery } from '../libs/theme'

const ALL = ''
const TASK_ROWS_PER_PAGE_OPTIONS = [10, 20, 30] as const

/** Matches API: project owner or task creator may DELETE /tasks/:id. */
function userCanDeleteTask(
  project: Project | null,
  task: Task,
  userId: string | undefined,
): boolean {
  if (!userId || !project) return false
  return project.owner_id === userId || task.created_by === userId
}
const DEFAULT_TASK_ROWS_PER_PAGE = TASK_ROWS_PER_PAGE_OPTIONS[0]

/** Native DnD payload (HTML5); keep in sync with drag handlers below. */
const DND_TASK_ID_TYPE = 'text/plain'

const TabRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space.xs};
  margin-bottom: ${({ theme }) => theme.space.md};
  border-bottom: ${({ theme }) => theme.borders.hairline} solid
    ${({ theme }) => theme.colors.border};
  padding-bottom: ${({ theme }) => theme.space.sm};
`

/** Status count tabs (todo / in progress / done) are desktop-only; mobile uses the filters panel. */
const DesktopOnlyTabRow = styled(TabRow)`
  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    display: none;
  }
`

const TabBtn = styled.button<{ $active?: boolean }>`
  padding: ${({ theme }) => `${theme.space.sm} ${theme.space.md}`};
  border: none;
  background: ${({ theme, $active }) =>
    $active ? theme.colors.bg : 'transparent'};
  color: ${({ theme, $active }) =>
    $active ? theme.colors.text : theme.colors.textMuted};
  font-weight: ${({ $active }) => ($active ? 600 : 500)};
  font-size: 0.875rem;
  border-radius: ${({ theme }) => theme.radii.sm};
  cursor: pointer;

  &:hover {
    background: ${({ theme }) => theme.colors.bg};
    color: ${({ theme }) => theme.colors.text};
  }
`

const DragDropHint = styled.p`
  margin: 0 0 ${({ theme }) => theme.space.sm};
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.textMuted};
  line-height: 1.4;
`

const DragDropSection = styled.div`
  padding: ${({ theme }) => `${theme.space.md} ${theme.space.md}`};
  padding-bottom: ${({ theme }) => theme.space.sm};
  border-bottom: ${({ theme }) => theme.borders.hairline} solid
    ${({ theme }) => theme.colors.border};
`

const StatusDropZones = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space.sm};
`

const StatusDropZone = styled.div<{ $active?: boolean }>`
  flex: 1 1 5.5rem;
  min-height: 2.5rem;
  padding: ${({ theme }) => theme.space.sm};
  border: ${({ theme }) => theme.borders.hairline} dashed
    ${({ theme, $active }) => ($active ? theme.colors.primary : theme.colors.border)};
  border-radius: ${({ theme }) => theme.radii.sm};
  background: ${({ theme, $active }) => ($active ? theme.colors.bg : theme.colors.surface)};
  color: ${({ theme, $active }) => ($active ? theme.colors.primary : theme.colors.textMuted)};
  font-size: 0.8125rem;
  font-weight: 600;
  text-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
  transition:
    background 0.12s ease,
    border-color 0.12s ease,
    color 0.12s ease;
`

const DraggableTaskRow = styled.tr<{
  $isDragging?: boolean
  $reorderLine?: 'before' | 'after' | null
}>`
  cursor: grab;

  &:active {
    cursor: grabbing;
  }

  ${({ $isDragging }) =>
    $isDragging &&
    `
    opacity: 0.55;
  `}

  ${({ $reorderLine, theme }) =>
    $reorderLine === 'before'
      ? `box-shadow: inset 0 3px 0 0 ${theme.colors.primary};`
      : $reorderLine === 'after'
        ? `box-shadow: inset 0 -3px 0 0 ${theme.colors.primary};`
        : ''}
`

const TableWrap = styled.div`
  overflow-x: auto;
  margin-top: ${({ theme }) => theme.space.md};
  border: ${({ theme }) => theme.borders.hairline} solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.md};
  background: ${({ theme }) => theme.colors.surface};

  .hide-sm {
    @media (max-width: ${({ theme }) => theme.breakpoints.belowMd}) {
      display: none;
    }
  }
`

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
`

const Th = styled.th`
  text-align: left;
  padding: ${({ theme }) => theme.space.sm} ${({ theme }) => theme.space.md};
  border-bottom: ${({ theme }) => theme.borders.hairline} solid
    ${({ theme }) => theme.colors.border};
  color: ${({ theme }) => theme.colors.textMuted};
  font-weight: 600;
  white-space: nowrap;
`

const Td = styled.td`
  padding: ${({ theme }) => theme.space.sm} ${({ theme }) => theme.space.md};
  border-bottom: ${({ theme }) => theme.borders.hairline} solid
    ${({ theme }) => theme.colors.border};
  vertical-align: middle;
`

const ActionsTh = styled(Th)`
  text-align: right;
`

const ActionsTd = styled(Td)`
  text-align: right;
  white-space: nowrap;
`

const TaskActions = styled.div`
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.space.xs};
  flex-wrap: wrap;
`

const DeleteTaskBtn = styled(Button).attrs(() => ({
  $variant: 'ghost' as const,
  type: 'button' as const,
}))`
  color: ${({ theme }) => theme.colors.danger};

  &:hover:not(:disabled) {
    color: ${({ theme }) => theme.colors.danger};
    background: ${({ theme }) => theme.colors.bg};
  }
`

const TitleCell = styled.div`
  font-weight: 600;
`

const Muted = styled.div`
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.textMuted};
  margin-top: ${({ theme }) => theme.space['2xs']};
`

const FilterBar = styled.div`
  display: flex;
  flex-wrap: wrap;
  width: 100%;
  gap: ${({ theme }) => theme.space.md};
  align-items: flex-end;
  margin-bottom: ${({ theme }) => theme.space.md};
`

const DesktopFilterBar = styled(FilterBar)`
  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    display: none;
  }
`

/** Mobile-only row: pagination only (filters open from header next to Add task). */
const MobilePaginationToolbar = styled.div`
  display: none;

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    display: flex;
    align-items: flex-end;
    width: 100%;
    margin-bottom: ${({ theme }) => theme.space.md};
    min-width: 0;
  }
`

const ProjectHeaderActions = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.sm};
  flex-shrink: 0;
`

const MobileOnlyHeaderFilter = styled.div`
  display: none;

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    display: flex;
    align-items: center;
  }
`

/** Same metrics as primary `Button` (e.g. Add task) so heights match. */
const MobileFiltersOpenBtn = styled(Button)`
  min-width: 3rem;
  padding: ${({ theme }) => `${theme.space.sm} ${theme.space.sm}`};
  flex-shrink: 0;
  gap: 0.3125rem;

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 ${({ theme }) => theme.focus.ringSpread}
      ${({ theme }) => theme.colors.focusRing};
  }
`

const MobileFiltersBackdrop = styled.div<{ $visible: boolean }>`
  display: ${({ $visible }) => ($visible ? 'block' : 'none')};
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  z-index: ${({ theme }) => theme.zIndex.modal - 1};
`

const MobileFiltersPanel = styled.div<{ $visible: boolean }>`
  display: ${({ $visible }) => ($visible ? 'block' : 'none')};
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: ${({ theme }) => theme.zIndex.modal};
  background: ${({ theme }) => theme.colors.surface};
  box-shadow: ${({ theme }) => theme.shadow.md};
  border-radius: 0 0 ${({ theme }) => theme.radii.lg} ${({ theme }) => theme.radii.lg};
  max-height: min(85vh, ${({ theme }) => theme.layout.mobileFiltersMax});
  overflow-y: auto;
`

const MobileFiltersPanelHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.space.md};
  padding: ${({ theme }) => `${theme.space.md} ${theme.space.lg}`};
  border-bottom: ${({ theme }) => theme.borders.hairline} solid
    ${({ theme }) => theme.colors.border};
`

const MobileFiltersPanelTitle = styled.h2`
  margin: 0;
  font-size: 1.0625rem;
  font-weight: 600;
`

const MobileFiltersCloseBtn = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  padding: 0;
  border: none;
  border-radius: ${({ theme }) => theme.radii.sm};
  background: transparent;
  color: ${({ theme }) => theme.colors.text};
  font-size: 1.5rem;
  line-height: 1;
  cursor: pointer;

  &:hover {
    background: ${({ theme }) => theme.colors.bg};
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 ${({ theme }) => theme.focus.ringSpread}
      ${({ theme }) => theme.colors.focusRing};
  }
`

const MobilePanelRow = styled.div`
  padding: ${({ theme }) => `${theme.space.md} ${theme.space.lg}`};
  border-bottom: ${({ theme }) => theme.borders.hairline} solid
    ${({ theme }) => theme.colors.border};

  &:last-of-type {
    border-bottom: none;
  }
`

const MobilePanelSelect = styled(Select)`
  width: 100%;
  margin-top: ${({ theme }) => theme.space.xs};
`

const FilterField = styled.div`
  min-width: 8.75rem;

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    width: 100%;
    min-width: 0;
  }
`

/** Full-width pagination on small screens; right-aligned flex growth on tablet+. */
const FilterPaginationSlot = styled.div`
  width: 100%;
  min-width: 0;

  @media (min-width: calc(${({ theme }) => theme.breakpoints.md} + ${({ theme }) => theme.borders.hairline})) {
    width: auto;
    flex: 1 1 12.5rem;
    margin-left: auto;
    display: flex;
    justify-content: flex-end;
    min-width: 0;
  }
`

const StatusSelect = styled(Select)`
  min-width: 8.75rem;
  padding: ${({ theme }) => `${theme.space.xs} ${theme.space.sm}`};
  font-size: 0.8125rem;
`

const STATUSES: TaskStatus[] = ['todo', 'in_progress', 'done']

const STATUS_ORDER: Record<TaskStatus, number> = {
  todo: 0,
  in_progress: 1,
  done: 2,
}

function sortTasksForView(rows: Task[]): Task[] {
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

function computeReorderRank(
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

function inferDropPlace(e: DragEvent, el: HTMLElement): 'before' | 'after' {
  const rect = el.getBoundingClientRect()
  return e.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
}

function IconTaskFilters() {
  return (
    <svg width="1.375rem" height="1.375rem" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 2v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function IconChevron({ direction }: { direction: 'up' | 'down' }) {
  return (
    <svg
      width="0.875rem"
      height="0.875rem"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
      style={{
        transform: direction === 'up' ? undefined : 'rotate(180deg)',
        flexShrink: 0,
      }}
    >
      <path d="M12 8l-6 6h12l-6-6z" />
    </svg>
  )
}

const BackLink = styled(Link)`
  display: inline-block;
  margin-bottom: ${({ theme }) => theme.space.md};
  color: ${({ theme }) => theme.colors.primary};
  font-weight: 600;
  font-size: 0.9375rem;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
`

const FilterSkeletonBar = styled.div`
  display: flex;
  flex-wrap: wrap;
  width: 100%;
  gap: ${({ theme }) => theme.space.md};
  align-items: flex-end;
  margin-bottom: ${({ theme }) => theme.space.md};
`

const FilterSkeletonBarDesktop = styled(FilterSkeletonBar)`
  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    display: none;
  }
`

const MobileFilterSkeletonRow = styled.div`
  display: none;

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    display: flex;
    align-items: flex-end;
    width: 100%;
    margin-bottom: ${({ theme }) => theme.space.md};
    min-width: 0;
  }
`

const SkelePagination = styled.div`
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.space.xs};
`

const SkeleField = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.xs};
`

const TitleSkeletonBlock = styled.div`
  flex: 1;
  min-width: 12.5rem;
`

/** Single project: filters, status tabs, paginated tasks, and inline task status updates with silent refetch. */
export function ProjectDetailPage() {
  const navigate = useNavigate()
  const { projectId } = useParams<{ projectId: string }>()
  const [searchParams, setSearchParams] = useSearchParams()
  const { token, user } = useAuth()
  const [project, setProject] = useState<Project | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [users, setUsers] = useState<UserPublic[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [taskModalOpen, setTaskModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null)
  const [deleteTaskError, setDeleteTaskError] = useState<string | null>(null)
  const [deletingTask, setDeletingTask] = useState(false)
  const [optimisticError, setOptimisticError] = useState<string | null>(null)
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false)
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null)
  const [dragOverStatus, setDragOverStatus] = useState<TaskStatus | null>(null)
  const [reorderHover, setReorderHover] = useState<{
    taskId: string
    place: 'before' | 'after'
  } | null>(null)
  const [taskTotal, setTaskTotal] = useState(0)
  const [statusCounts, setStatusCounts] = useState<Record<TaskStatus, number>>({
    todo: 0,
    in_progress: 0,
    done: 0,
  })

  const filterStatus = useMemo(
    () => parseTaskStatusFilterFromQuery(searchParams.get('status')),
    [searchParams],
  )
  const filterAssignee = useMemo(
    () => parseAssigneeFromQuery(searchParams.get('assignee')),
    [searchParams],
  )
  const tab = useMemo(
    () => parseTaskTabFromQuery(searchParams.get('tab')),
    [searchParams],
  )
  const taskPage = useMemo(
    () => parsePageFromQuery(searchParams.get('page')),
    [searchParams],
  )
  const taskPageSize = useMemo(
    () =>
      parseRowsPerPageFromQuery(
        searchParams.get('limit'),
        TASK_ROWS_PER_PAGE_OPTIONS,
        DEFAULT_TASK_ROWS_PER_PAGE,
      ),
    [searchParams],
  )

  const mergeTaskQuery = useCallback(
    (patch: Record<string, string | undefined>) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [k, v] of Object.entries(patch)) {
            if (v === undefined) continue
            if (v === '') next.delete(k)
            else next.set(k, v)
          }
          pruneTaskListQueryParams(next, DEFAULT_TASK_ROWS_PER_PAGE)
          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  const onStatusFilterChange = useCallback(
    (v: TaskStatus | typeof ALL) => {
      if (v === ALL) {
        mergeTaskQuery({
          page: '1',
          status: '',
          tab: STATUSES[tab],
        })
      } else {
        mergeTaskQuery({
          page: '1',
          status: v,
          tab: '',
        })
      }
    },
    [mergeTaskQuery, tab],
  )

  const onAssigneeFilterChange = useCallback(
    (value: string) => {
      mergeTaskQuery({
        page: '1',
        assignee: value || '',
      })
    },
    [mergeTaskQuery],
  )

  const load = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!token || !projectId) return
      // `silent`: skip full-page loading state (e.g. after PATCH) so the table does not flash skeleton.
      if (!opts?.silent) {
        setLoading(true)
        setError(null)
      }
      try {
        // API `status`: explicit filter, or current tab when no status/assignee filter, or omit when assignee-only.
        const effectiveStatus: TaskStatus | undefined =
          filterStatus !== ALL
            ? (filterStatus as TaskStatus)
            : filterAssignee === ALL
              ? STATUSES[tab]
              : undefined

        const [projFull, taskRes, usersRes] = await Promise.all([
          getProjectApi(token, projectId),
          listProjectTasksApi(token, projectId, {
            status: effectiveStatus,
            assignee: filterAssignee || undefined,
            page: taskPage,
            limit: taskPageSize,
          }),
          listUsersApi(token),
        ])
        setProject({
          id: projFull.id,
          name: projFull.name,
          description: projFull.description,
          owner_id: projFull.owner_id,
          created_at: projFull.created_at,
          owner_name: projFull.owner_name,
        })
        setTasks(sortTasksForView(taskRes.tasks))
        setTaskTotal(taskRes.total)
        setStatusCounts(taskRes.status_counts)
        if (taskRes.page !== taskPage) {
          mergeTaskQuery({ page: String(taskRes.page) })
        }
        setUsers(usersRes.users)
      } catch (err) {
        if (!opts?.silent) {
          setProject(null)
          setError(
            err instanceof ApiError ? err.message : 'Failed to load project',
          )
        }
      } finally {
        if (!opts?.silent) {
          setLoading(false)
        }
      }
    },
    [
      token,
      projectId,
      filterStatus,
      filterAssignee,
      tab,
      taskPage,
      taskPageSize,
      mergeTaskQuery,
    ],
  )

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!mobileFiltersOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [mobileFiltersOpen])

  useEffect(() => {
    if (!mobileFiltersOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileFiltersOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mobileFiltersOpen])

  useEffect(() => {
    const mq = window.matchMedia(mediaQuery.minWidthDesktop)
    const onChange = () => {
      if (mq.matches) setMobileFiltersOpen(false)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const showTabs = filterStatus === ALL && filterAssignee === ALL

  async function handleStatusChange(task: Task, next: TaskStatus) {
    if (!token || task.status === next) return
    setOptimisticError(null)
    const prev = task.status
    setTasks((rows) => rows.map((t) => (t.id === task.id ? { ...t, status: next } : t)))
    try {
      await updateTaskApi(token, task.id, { status: next })
      await load({ silent: true })
    } catch (e) {
      setTasks((rows) => rows.map((t) => (t.id === task.id ? { ...t, status: prev } : t)))
      setOptimisticError(
        e instanceof ApiError ? e.message : 'Could not update status. Reverted.',
      )
    }
  }

  function endNativeDrag() {
    setDraggingTaskId(null)
    setDragOverStatus(null)
    setReorderHover(null)
  }

  function handleTaskRowDragStart(e: DragEvent, taskId: string) {
    e.dataTransfer.setData(DND_TASK_ID_TYPE, taskId)
    e.dataTransfer.effectAllowed = 'move'
    setDraggingTaskId(taskId)
  }

  function handleStatusZoneDragOver(e: DragEvent, status: TaskStatus) {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDragOverStatus(status)
    setReorderHover(null)
  }

  function handleStatusZoneDrop(e: DragEvent, targetStatus: TaskStatus) {
    e.preventDefault()
    const id = e.dataTransfer.getData(DND_TASK_ID_TYPE).trim()
    endNativeDrag()
    if (!id) return
    const task = tasks.find((t) => t.id === id)
    if (task) void handleStatusChange(task, targetStatus)
  }

  function handleRowDragOver(e: DragEvent, targetTask: Task) {
    if (!draggingTaskId || draggingTaskId === targetTask.id) return
    const dragged = tasks.find((t) => t.id === draggingTaskId)
    if (!dragged || dragged.status !== targetTask.status) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setReorderHover({
      taskId: targetTask.id,
      place: inferDropPlace(e, e.currentTarget as HTMLElement),
    })
  }

  function handleRowDragLeave(e: DragEvent) {
    const rel = e.relatedTarget as Node | null
    if (rel && (e.currentTarget as Node).contains(rel)) return
    setReorderHover(null)
  }

  async function persistSortRank(task: Task, newRank: number) {
    if (!token) return
    if (Math.abs(task.sort_rank - newRank) < 1e-12) return
    setOptimisticError(null)
    const prevRank = task.sort_rank
    setTasks((rows) =>
      sortTasksForView(
        rows.map((t) => (t.id === task.id ? { ...t, sort_rank: newRank } : t)),
      ),
    )
    try {
      await updateTaskApi(token, task.id, { sort_rank: newRank })
      await load({ silent: true })
    } catch (err) {
      setTasks((rows) =>
        sortTasksForView(
          rows.map((t) => (t.id === task.id ? { ...t, sort_rank: prevRank } : t)),
        ),
      )
      setOptimisticError(
        err instanceof ApiError ? err.message : 'Could not reorder task. Reverted.',
      )
    }
  }

  function handleRowDrop(e: DragEvent, targetTask: Task) {
    e.preventDefault()
    e.stopPropagation()
    const id = e.dataTransfer.getData(DND_TASK_ID_TYPE).trim()
    const place =
      reorderHover?.taskId === targetTask.id
        ? reorderHover.place
        : inferDropPlace(e, e.currentTarget as HTMLElement)
    if (!id) {
      endNativeDrag()
      return
    }
    const dragged = tasks.find((t) => t.id === id)
    endNativeDrag()
    if (!dragged || dragged.id === targetTask.id) return
    const newRank = computeReorderRank(tasks, id, targetTask.id, place)
    if (newRank == null) return
    if (Math.abs(newRank - dragged.sort_rank) < 1e-9) return
    void persistSortRank(dragged, newRank)
  }

  function openNewTask() {
    setEditingTask(null)
    setTaskModalOpen(true)
  }

  function openEditTask(t: Task) {
    setEditingTask(t)
    setTaskModalOpen(true)
  }

  async function handleConfirmDeleteTask() {
    if (!token || !taskToDelete) return
    setDeletingTask(true)
    setDeleteTaskError(null)
    try {
      await deleteTaskApi(token, taskToDelete.id)
      if (editingTask?.id === taskToDelete.id) {
        setTaskModalOpen(false)
        setEditingTask(null)
      }
      setTaskToDelete(null)
      await load({ silent: true })
    } catch (err) {
      setDeleteTaskError(
        err instanceof ApiError ? err.message : 'Could not delete task',
      )
    } finally {
      setDeletingTask(false)
    }
  }

  if (!projectId) {
    return <Alert $tone="error">Missing project</Alert>
  }

  if (loading && !project) {
    return (
      <>
        <BackLink to="/projects">← Projects</BackLink>
        <Row $justify="space-between" $align="flex-start" $wrap style={{ marginBottom: '0.5rem' }}>
          <TitleSkeletonBlock aria-busy="true" aria-label="Loading project">
            <SkeletonBar $height="1.65rem" $width="min(100%, 17.5rem)" />
            <SkeletonBar
              $height="0.9rem"
              $width="min(100%, 26.25rem)"
              style={{ marginTop: '0.5rem' }}
            />
          </TitleSkeletonBlock>
          <ProjectHeaderActions>
            <Button type="button" disabled>
              Add task
            </Button>
            <MobileOnlyHeaderFilter aria-hidden>
              <SkeletonBar
                $height="2.75rem"
                $width="3rem"
                style={{ borderRadius: '0.5rem', flexShrink: 0 }}
              />
            </MobileOnlyHeaderFilter>
          </ProjectHeaderActions>
        </Row>
        <FilterSkeletonBarDesktop>
          <SkeleField>
            <SkeletonBar $height="0.75rem" $width="3rem" />
            <SkeletonBar $height="2.35rem" $width="8.75rem" />
          </SkeleField>
          <SkeleField>
            <SkeletonBar $height="0.75rem" $width="3.875rem" />
            <SkeletonBar $height="2.35rem" $width="10.5rem" />
          </SkeleField>
          <SkelePagination aria-hidden>
            <SkeletonBar $height="0.875rem" $width="5.75rem" />
            <SkeletonBar $height="2.35rem" $width="2.35rem" style={{ borderRadius: '50%' }} />
            <SkeletonBar $height="2.35rem" $width="2.35rem" style={{ borderRadius: '50%' }} />
          </SkelePagination>
        </FilterSkeletonBarDesktop>
        <MobileFilterSkeletonRow aria-hidden>
          <SkelePagination style={{ marginLeft: 0, width: '100%', justifyContent: 'flex-start' }}>
            <SkeletonBar $height="0.875rem" $width="5.75rem" />
            <SkeletonBar $height="2.35rem" $width="2.35rem" style={{ borderRadius: '50%' }} />
            <SkeletonBar $height="2.35rem" $width="2.35rem" style={{ borderRadius: '50%' }} />
          </SkelePagination>
        </MobileFilterSkeletonRow>
        <DesktopOnlyTabRow role="tablist" aria-label="Task status">
          {STATUSES.map((s, i) => (
            <TabBtn
              key={s}
              type="button"
              role="tab"
              disabled
              tabIndex={-1}
              aria-selected={i === 0}
              $active={i === 0}
            >
              {s.replace('_', ' ')} (…)
            </TabBtn>
          ))}
        </DesktopOnlyTabRow>
        <TableWrap>
          <Table>
            <thead>
              <tr>
                <Th>Title</Th>
                <Th className="hide-sm">Priority</Th>
                <Th>Status</Th>
                <Th className="hide-sm">Due</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              <TaskTableSkeletonRows rows={6} />
            </tbody>
          </Table>
        </TableWrap>
      </>
    )
  }

  if (error && !project) {
    return (
      <>
        <Alert $tone="error" style={{ marginBottom: '1rem' }}>
          {error}
        </Alert>
        <Button type="button" $variant="secondary" onClick={() => navigate('/projects')}>
          Back to projects
        </Button>
      </>
    )
  }

  return (
    <>
      <BackLink to="/projects">← Projects</BackLink>

      <Row $justify="space-between" $align="flex-start" $wrap style={{ marginBottom: '0.5rem' }}>
        <div>
          <PageTitle style={{ marginBottom: '0.5rem' }}>{project?.name ?? '…'}</PageTitle>
          {project?.description ? (
            <Subtitle style={{ marginBottom: 0 }}>{project.description}</Subtitle>
          ) : null}
        </div>
        <ProjectHeaderActions>
          <Button type="button" onClick={openNewTask}>
            Add task
          </Button>
          <MobileOnlyHeaderFilter>
            <MobileFiltersOpenBtn
              type="button"
              disabled={loading}
              aria-expanded={mobileFiltersOpen}
              aria-controls="task-mobile-filters-panel"
              aria-label={mobileFiltersOpen ? 'Close filters menu' : 'Open filters menu'}
              onClick={() => setMobileFiltersOpen((o) => !o)}
            >
              <IconTaskFilters />
              <IconChevron direction={mobileFiltersOpen ? 'up' : 'down'} />
            </MobileFiltersOpenBtn>
          </MobileOnlyHeaderFilter>
        </ProjectHeaderActions>
      </Row>

      {error && (
        <Alert $tone="info" style={{ marginBottom: '1rem' }}>
          {error}
        </Alert>
      )}

      {optimisticError && (
        <Alert $tone="error" style={{ marginBottom: '1rem' }}>
          {optimisticError}
        </Alert>
      )}

      <DesktopFilterBar>
        <FilterField>
          <Label htmlFor="f-status" style={{ marginBottom: '0.25rem' }}>
            Status
          </Label>
          <Select
            id="f-status"
            value={filterStatus}
            disabled={loading}
            onChange={(e) =>
              onStatusFilterChange(e.target.value as TaskStatus | typeof ALL)
            }
          >
            <option value={ALL}>All</option>
            <option value="todo">todo</option>
            <option value="in_progress">in progress</option>
            <option value="done">done</option>
          </Select>
        </FilterField>
        <FilterField>
          <Label htmlFor="f-assignee" style={{ marginBottom: '0.25rem' }}>
            Assignee
          </Label>
          <Select
            id="f-assignee"
            value={filterAssignee}
            disabled={loading}
            onChange={(e) => onAssigneeFilterChange(e.target.value)}
          >
            <option value={ALL}>Anyone</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.id === user?.id ? `${u.name} (you)` : u.name}
              </option>
            ))}
          </Select>
        </FilterField>
        {taskTotal > 0 ? (
          <FilterPaginationSlot>
            <PaginationBar
              variant="inline"
              page={taskPage}
              total={taskTotal}
              limit={taskPageSize}
              onPageChange={(p) => mergeTaskQuery({ page: String(p) })}
              disabled={loading}
              aria-label="Tasks pagination"
              pageSize={taskPageSize}
              pageSizeOptions={TASK_ROWS_PER_PAGE_OPTIONS}
              onPageSizeChange={(n) => {
                mergeTaskQuery({ page: '1', limit: String(n) })
              }}
            />
          </FilterPaginationSlot>
        ) : null}
      </DesktopFilterBar>

      {taskTotal > 0 ? (
        <MobilePaginationToolbar>
          <FilterPaginationSlot>
            <PaginationBar
              variant="inline"
              page={taskPage}
              total={taskTotal}
              limit={taskPageSize}
              onPageChange={(p) => mergeTaskQuery({ page: String(p) })}
              disabled={loading}
              aria-label="Tasks pagination"
              pageSize={taskPageSize}
              pageSizeOptions={TASK_ROWS_PER_PAGE_OPTIONS}
              onPageSizeChange={(n) => {
                mergeTaskQuery({ page: '1', limit: String(n) })
              }}
            />
          </FilterPaginationSlot>
        </MobilePaginationToolbar>
      ) : null}

      <MobileFiltersBackdrop
        $visible={mobileFiltersOpen}
        onClick={() => setMobileFiltersOpen(false)}
        aria-hidden
      />
      <MobileFiltersPanel
        id="task-mobile-filters-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-mobile-filters-title"
        $visible={mobileFiltersOpen}
      >
        <MobileFiltersPanelHeader>
          <MobileFiltersPanelTitle id="task-mobile-filters-title">
            Filters
          </MobileFiltersPanelTitle>
          <MobileFiltersCloseBtn
            type="button"
            aria-label="Close filters"
            onClick={() => setMobileFiltersOpen(false)}
          >
            ×
          </MobileFiltersCloseBtn>
        </MobileFiltersPanelHeader>
        <MobilePanelRow>
          <Label htmlFor="mf-status" style={{ display: 'block' }}>
            Status
          </Label>
          <MobilePanelSelect
            id="mf-status"
            value={filterStatus}
            disabled={loading}
            onChange={(e) =>
              onStatusFilterChange(e.target.value as TaskStatus | typeof ALL)
            }
          >
            <option value={ALL}>All</option>
            <option value="todo">todo</option>
            <option value="in_progress">in progress</option>
            <option value="done">done</option>
          </MobilePanelSelect>
        </MobilePanelRow>
        <MobilePanelRow>
          <Label htmlFor="mf-assignee" style={{ display: 'block' }}>
            Assignee
          </Label>
          <MobilePanelSelect
            id="mf-assignee"
            value={filterAssignee}
            disabled={loading}
            onChange={(e) => onAssigneeFilterChange(e.target.value)}
          >
            <option value={ALL}>Anyone</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.id === user?.id ? `${u.name} (you)` : u.name}
              </option>
            ))}
          </MobilePanelSelect>
        </MobilePanelRow>
        <MobilePanelRow>
          <Button
            type="button"
            $variant="secondary"
            style={{ width: '100%' }}
            onClick={() => setMobileFiltersOpen(false)}
          >
            Done
          </Button>
        </MobilePanelRow>
      </MobileFiltersPanel>

      {showTabs && (
        <DesktopOnlyTabRow role="tablist" aria-label="Task status">
          {STATUSES.map((s, i) => (
            <TabBtn
              key={s}
              type="button"
              role="tab"
              aria-selected={tab === i}
              $active={tab === i}
              onClick={() => {
                mergeTaskQuery({
                  page: '1',
                  tab: STATUSES[i],
                })
              }}
            >
              {s.replace('_', ' ')} ({statusCounts[s]})
            </TabBtn>
          ))}
        </DesktopOnlyTabRow>
      )}

      <TableWrap aria-busy={loading}>
        {!loading && tasks.length > 0 ? (
          <DragDropSection>
            <DragDropHint id="task-dnd-hint">
              Drag onto a status zone to change status, or onto another row with the same status to
              reorder. You can still use the status menu or keyboard as usual.
            </DragDropHint>
            <StatusDropZones
              role="group"
              aria-labelledby="task-dnd-hint"
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                  setDragOverStatus(null)
                }
              }}
            >
              {STATUSES.map((s) => (
                <StatusDropZone
                  key={s}
                  $active={dragOverStatus === s}
                  onDragOver={(e) => handleStatusZoneDragOver(e, s)}
                  onDrop={(e) => handleStatusZoneDrop(e, s)}
                >
                  Drop: {s.replace('_', ' ')}
                </StatusDropZone>
              ))}
            </StatusDropZones>
          </DragDropSection>
        ) : null}
        <Table>
          <thead>
            <tr>
              <Th>Title</Th>
              <Th className="hide-sm">Priority</Th>
              <Th>Status</Th>
              <Th className="hide-sm">Due</Th>
              <ActionsTh>Actions</ActionsTh>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TaskTableSkeletonRows rows={5} />
            ) : (
              tasks.map((t) => (
                <DraggableTaskRow
                  key={t.id}
                  draggable={Boolean(token) && !loading}
                  $isDragging={draggingTaskId === t.id}
                  $reorderLine={
                    reorderHover?.taskId === t.id ? reorderHover.place : null
                  }
                  onDragStart={(e) => handleTaskRowDragStart(e, t.id)}
                  onDragEnd={endNativeDrag}
                  onDragOver={(e) => handleRowDragOver(e, t)}
                  onDragLeave={handleRowDragLeave}
                  onDrop={(e) => handleRowDrop(e, t)}
                >
                  <Td>
                    <TitleCell>{t.title}</TitleCell>
                    {t.description ? <Muted>{t.description}</Muted> : null}
                  </Td>
                  <Td className="hide-sm">{t.priority}</Td>
                  <Td>
                    <StatusSelect
                      draggable={false}
                      value={t.status}
                      onChange={(e) =>
                        handleStatusChange(t, e.target.value as TaskStatus)
                      }
                      aria-label={`Status for ${t.title}`}
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s.replace('_', ' ')}
                        </option>
                      ))}
                    </StatusSelect>
                  </Td>
                  <Td className="hide-sm">{t.due_date ?? '—'}</Td>
                  <ActionsTd>
                    <TaskActions>
                      <Button
                        type="button"
                        $variant="ghost"
                        draggable={false}
                        onClick={() => openEditTask(t)}
                      >
                        Edit
                      </Button>
                      {userCanDeleteTask(project, t, user?.id) ? (
                        <DeleteTaskBtn
                          draggable={false}
                          aria-label={`Delete task ${t.title}`}
                          onClick={() => {
                            setDeleteTaskError(null)
                            setTaskToDelete(t)
                          }}
                        >
                          Delete
                        </DeleteTaskBtn>
                      ) : null}
                    </TaskActions>
                  </ActionsTd>
                </DraggableTaskRow>
              ))
            )}
          </tbody>
        </Table>
      </TableWrap>

      {taskTotal === 0 && !loading && (
        <Card style={{ marginTop: '1rem' }}>
          <CardBody>
            <Muted>No tasks match the current view.</Muted>
          </CardBody>
        </Card>
      )}

      {token && projectId && (
        <>
          <TaskDeleteModal
            open={taskToDelete != null}
            taskTitle={taskToDelete?.title ?? ''}
            onClose={() => {
              if (!deletingTask) {
                setTaskToDelete(null)
                setDeleteTaskError(null)
              }
            }}
            onConfirm={handleConfirmDeleteTask}
            deleting={deletingTask}
            error={deleteTaskError}
          />
          <TaskFormModal
            open={taskModalOpen}
            onClose={() => setTaskModalOpen(false)}
            token={token}
            projectId={projectId}
            task={editingTask}
            users={users}
            onSaved={() => void load({ silent: true })}
          />
        </>
      )}
    </>
  )
}
