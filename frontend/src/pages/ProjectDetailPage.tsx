import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import styled from 'styled-components'
import { Button } from '../libs/ui/Button'
import { Select } from '../libs/ui/Select'
import { Label } from '../libs/ui/Input'
import { Card, CardBody } from '../libs/ui/Card'
import { Spinner } from '../libs/ui/Spinner'
import { Alert } from '../libs/ui/Alert'
import { PageTitle, Subtitle } from '../libs/layout/PageTitle'
import { Row } from '../libs/layout/Stack'
import { useAuth } from '../context/AuthContext'
import {
  getProject,
  listTasks,
  listUsersPublic,
  MockApiError,
  updateTask,
} from '../mock/mockApi'
import type { Project, Task, TaskStatus } from '../mock/types'
import type { UserPublic } from '../mock/types'
import { TaskFormModal } from '../components/TaskFormModal'

const ALL = ''

const TabRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space.xs};
  margin-bottom: ${({ theme }) => theme.space.md};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  padding-bottom: ${({ theme }) => theme.space.sm};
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

const TableWrap = styled.div`
  overflow-x: auto;
  margin-top: ${({ theme }) => theme.space.md};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.md};
  background: ${({ theme }) => theme.colors.surface};

  .hide-sm {
    @media (max-width: 767px) {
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
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  color: ${({ theme }) => theme.colors.textMuted};
  font-weight: 600;
  white-space: nowrap;
`

const Td = styled.td`
  padding: ${({ theme }) => theme.space.sm} ${({ theme }) => theme.space.md};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  vertical-align: middle;
`

const TitleCell = styled.div`
  font-weight: 600;
`

const Muted = styled.div`
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.textMuted};
  margin-top: 2px;
`

const FilterBar = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.space.md};
  align-items: flex-end;
  margin-bottom: ${({ theme }) => theme.space.md};
`

const FilterField = styled.div`
  min-width: 140px;
`

const StatusSelect = styled(Select)`
  min-width: 140px;
  padding: ${({ theme }) => `${theme.space.xs} ${theme.space.sm}`};
  font-size: 0.8125rem;
`

const STATUSES: TaskStatus[] = ['todo', 'in_progress', 'done']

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

export function ProjectDetailPage() {
  const navigate = useNavigate()
  const { projectId } = useParams<{ projectId: string }>()
  const { token, user } = useAuth()
  const [project, setProject] = useState<Project | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [users, setUsers] = useState<UserPublic[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filterStatus, setFilterStatus] = useState<TaskStatus | typeof ALL>(ALL)
  const [filterAssignee, setFilterAssignee] = useState<string>(ALL)
  const [tab, setTab] = useState(0)
  const [taskModalOpen, setTaskModalOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [optimisticError, setOptimisticError] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (!token || !projectId) return
    setLoading(true)
    setError(null)
    try {
      const [proj, taskRes] = await Promise.all([
        getProject(token, projectId),
        listTasks(token, projectId, {
          status: filterStatus || undefined,
          assignee: filterAssignee || undefined,
        }),
      ])
      setProject(proj)
      setTasks(taskRes.tasks)
      setUsers(listUsersPublic())
    } catch (err) {
      setProject(null)
      setError(err instanceof MockApiError ? err.message : 'Failed to load')
    } finally {
      setLoading(false)
    }
  }, [token, projectId, filterStatus, filterAssignee])

  useEffect(() => {
    void load()
  }, [load])

  const grouped = useMemo(() => {
    const g: Record<TaskStatus, Task[]> = {
      todo: [],
      in_progress: [],
      done: [],
    }
    for (const t of tasks) {
      g[t.status].push(t)
    }
    return g
  }, [tasks])

  const tabStatus = STATUSES[tab] ?? 'todo'
  const showTabs = filterStatus === ALL && filterAssignee === ALL
  const visibleTasks = showTabs ? grouped[tabStatus] : tasks

  async function handleStatusChange(task: Task, next: TaskStatus) {
    if (!token || task.status === next) return
    const snapshot = tasks
    setOptimisticError(null)
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: next } : t)),
    )
    try {
      const updated = await updateTask(token, task.id, { status: next })
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)))
    } catch {
      setTasks(snapshot)
      setOptimisticError('Could not update status. Reverted.')
    }
  }

  function openNewTask() {
    setEditingTask(null)
    setTaskModalOpen(true)
  }

  function openEditTask(t: Task) {
    setEditingTask(t)
    setTaskModalOpen(true)
  }

  if (!projectId) {
    return <Alert $tone="error">Missing project</Alert>
  }

  if (loading && !project) {
    return <Spinner />
  }

  if (error && !project) {
    return (
      <>
        <Alert $tone="error" style={{ marginBottom: 16 }}>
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

      <Row $justify="space-between" $align="flex-start" $wrap style={{ marginBottom: 8 }}>
        <div>
          <PageTitle style={{ marginBottom: 8 }}>{project?.name ?? '…'}</PageTitle>
          {project?.description ? (
            <Subtitle style={{ marginBottom: 0 }}>{project.description}</Subtitle>
          ) : null}
        </div>
        <Button type="button" onClick={openNewTask}>
          Add task
        </Button>
      </Row>

      {error && (
        <Alert $tone="info" style={{ marginBottom: 16 }}>
          {error}
        </Alert>
      )}

      {optimisticError && (
        <Alert $tone="error" style={{ marginBottom: 16 }}>
          {optimisticError}
        </Alert>
      )}

      <FilterBar>
        <FilterField>
          <Label htmlFor="f-status" style={{ marginBottom: 4 }}>
            Status
          </Label>
          <Select
            id="f-status"
            value={filterStatus}
            onChange={(e) =>
              setFilterStatus(e.target.value as TaskStatus | typeof ALL)
            }
          >
            <option value={ALL}>All</option>
            <option value="todo">todo</option>
            <option value="in_progress">in progress</option>
            <option value="done">done</option>
          </Select>
        </FilterField>
        <FilterField>
          <Label htmlFor="f-assignee" style={{ marginBottom: 4 }}>
            Assignee
          </Label>
          <Select
            id="f-assignee"
            value={filterAssignee}
            onChange={(e) => setFilterAssignee(e.target.value)}
          >
            <option value={ALL}>Anyone</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.id === user?.id ? `${u.name} (you)` : u.name}
              </option>
            ))}
          </Select>
        </FilterField>
      </FilterBar>

      {showTabs && (
        <TabRow role="tablist" aria-label="Task status">
          {STATUSES.map((s, i) => (
            <TabBtn
              key={s}
              type="button"
              role="tab"
              aria-selected={tab === i}
              $active={tab === i}
              onClick={() => setTab(i)}
            >
              {s.replace('_', ' ')} ({grouped[s].length})
            </TabBtn>
          ))}
        </TabRow>
      )}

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
            {visibleTasks.map((t) => (
              <tr key={t.id}>
                <Td>
                  <TitleCell>{t.title}</TitleCell>
                  {t.description ? <Muted>{t.description}</Muted> : null}
                </Td>
                <Td className="hide-sm">{t.priority}</Td>
                <Td>
                  <StatusSelect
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
                <Td>
                  <Button type="button" $variant="ghost" onClick={() => openEditTask(t)}>
                    Edit
                  </Button>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </TableWrap>

      {visibleTasks.length === 0 && !loading && (
        <Card style={{ marginTop: 16 }}>
          <CardBody>
            <Muted>No tasks match the current view.</Muted>
          </CardBody>
        </Card>
      )}

      {token && projectId && (
        <TaskFormModal
          open={taskModalOpen}
          onClose={() => setTaskModalOpen(false)}
          token={token}
          projectId={projectId}
          task={editingTask}
          users={users}
          onSaved={() => void load()}
        />
      )}
    </>
  )
}
