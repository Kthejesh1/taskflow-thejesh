import { useCallback, useEffect, useMemo, useState, type DragEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Button } from '../../libs/ui/Button'
import { Select } from '../../libs/ui/Select'
import { Label } from '../../libs/ui/Input'
import { Card, CardBody } from '../../libs/ui/Card'
import { Alert } from '../../libs/ui/Alert'
import { SkeletonBar } from '../../libs/ui/Skeleton'
import { TaskTableSkeletonRows } from '../../components/TaskTableSkeletonRows'
import { PageTitle, Subtitle } from '../../libs/layout/PageTitle'
import { Row } from '../../libs/layout/Stack'
import { useAuth } from '../../context/AuthContext'
import {
  ApiError,
  deleteTaskApi,
  getProjectApi,
  listProjectTasksApi,
  listUsersApi,
  updateTaskApi,
} from '../../api/apiService'
import type { Project, Task, TaskStatus } from '../../mock/types'
import type { UserPublic } from '../../mock/types'
import { TaskDeleteModal } from '../../components/TaskDeleteModal'
import { TaskFormModal } from '../../components/TaskFormModal'
import { PaginationBar } from '../../libs/ui/PaginationBar'
import {
  parseAssigneeFromQuery,
  parsePageFromQuery,
  parseRowsPerPageFromQuery,
  parseTaskStatusFilterFromQuery,
  pruneTaskListQueryParams,
} from '../../lib/urlQueryParsers'
import { mediaQuery } from '../../libs/theme'
import type { TaskReorderHover } from './projectDetailTypes'
import {
  ALL,
  computeReorderRank,
  DEFAULT_TASK_ROWS_PER_PAGE,
  DND_TASK_ID_TYPE,
  inferDropPlace,
  sortTasksForView,
  STATUSES,
  taskAssigneeLabel,
  TASK_ROWS_PER_PAGE_OPTIONS,
  userCanDeleteTask,
} from './projectDetailHelpers'
import { IconChevron, IconTaskFilters } from './ProjectDetailIcons'
import {
  ActionsTd,
  ActionsTh,
  CellEllipsis,
  DeleteTaskBtn,
  DesktopFilterBar,
  DragDropHint,
  DragDropSection,
  DraggableTaskRow,
  FilterField,
  FilterPaginationSlot,
  FilterSkeletonBarDesktop,
  MobileFilterSkeletonRow,
  MobileFiltersBackdrop,
  MobileFiltersCloseBtn,
  MobileFiltersOpenBtn,
  MobileFiltersPanel,
  MobileFiltersPanelHeader,
  MobileFiltersPanelTitle,
  MobileOnlyHeaderFilter,
  MobilePanelRow,
  MobilePanelSelect,
  MobilePaginationToolbar,
  Muted,
  ProjectHeaderActions,
  SkeleField,
  SkelePagination,
  StatusDropZone,
  StatusDropZones,
  StatusSelect,
  Table,
  TableWrap,
  TaskActions,
  TaskAssigneeTh,
  TaskDescEllipsis,
  TaskDueTh,
  TaskPriorityTh,
  TaskStatusTh,
  TaskTitleTh,
  Td,
  TitleCell,
  TitleDataTd,
  TitleSkeletonBlock,
} from './projectDetailStyles'

/** Single project: filters, paginated tasks, drag-and-drop status/reorder, and silent refetch after mutations. */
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
  const [reorderHover, setReorderHover] = useState<TaskReorderHover | null>(null)
  const [taskTotal, setTaskTotal] = useState(0)

  const filterStatus = useMemo(
    () => parseTaskStatusFilterFromQuery(searchParams.get('status')),
    [searchParams],
  )
  const filterAssignee = useMemo(
    () => parseAssigneeFromQuery(searchParams.get('assignee')),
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
          tab: '',
        })
      } else {
        mergeTaskQuery({
          page: '1',
          status: v,
          tab: '',
        })
      }
    },
    [mergeTaskQuery],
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
        // API `status`: set when the status dropdown filters; otherwise all statuses (omit param).
        const effectiveStatus: TaskStatus | undefined =
          filterStatus !== ALL ? (filterStatus as TaskStatus) : undefined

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
        <TableWrap>
          <Table>
            <thead>
              <tr>
                <TaskTitleTh>Title</TaskTitleTh>
                <TaskPriorityTh className="hide-sm">Priority</TaskPriorityTh>
                <TaskStatusTh>Status</TaskStatusTh>
                <TaskAssigneeTh className="hide-sm">Assignee</TaskAssigneeTh>
                <TaskDueTh className="hide-sm">Due</TaskDueTh>
                <ActionsTh aria-hidden />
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

      <TableWrap aria-busy={loading}>
        {!loading && tasks.length > 0 ? (
          <DragDropSection>
            <DragDropHint id="task-dnd-hint">
              Drag onto a status zone to change status, or onto another row with the same status to
              reorder.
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
              <TaskTitleTh>Title</TaskTitleTh>
              <TaskPriorityTh className="hide-sm">Priority</TaskPriorityTh>
              <TaskStatusTh>Status</TaskStatusTh>
              <TaskAssigneeTh className="hide-sm">Assignee</TaskAssigneeTh>
              <TaskDueTh className="hide-sm">Due</TaskDueTh>
              <ActionsTh>Actions</ActionsTh>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <TaskTableSkeletonRows rows={5} />
            ) : (
              tasks.map((t) => {
                const assigneeText = taskAssigneeLabel(
                  t.assignee_id,
                  users,
                  user?.id,
                )
                const dueText = t.due_date ?? '—'
                return (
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
                    <TitleDataTd>
                      <TitleCell title={t.title}>{t.title}</TitleCell>
                      {t.description ? (
                        <TaskDescEllipsis title={t.description}>
                          {t.description}
                        </TaskDescEllipsis>
                      ) : null}
                    </TitleDataTd>
                    <Td className="hide-sm">
                      <CellEllipsis title={t.priority}>{t.priority}</CellEllipsis>
                    </Td>
                    <Td>
                      <StatusSelect
                        draggable={false}
                        value={t.status}
                        title={`Status: ${t.status.replace('_', ' ')}`}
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
                    <Td className="hide-sm">
                      <CellEllipsis title={assigneeText}>{assigneeText}</CellEllipsis>
                    </Td>
                    <Td className="hide-sm">
                      <CellEllipsis title={dueText}>{dueText}</CellEllipsis>
                    </Td>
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
                )
              })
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
