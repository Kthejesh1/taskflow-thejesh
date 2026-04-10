import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link as RouterLink, useParams } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  Typography,
} from '@mui/material'
import type { Project, Task, TaskStatus } from '../types/api'
import { api, ApiError } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { TaskDialog } from '../components/TaskDialog'

const ALL = '' as const

export function ProjectDetailPage() {
  const { projectId } = useParams<{ projectId: string }>()
  const { token, user } = useAuth()
  const [project, setProject] = useState<Project | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filterStatus, setFilterStatus] = useState<TaskStatus | typeof ALL>(
    ALL,
  )
  const [filterAssignee, setFilterAssignee] = useState<string>(ALL)
  const [taskDialogOpen, setTaskDialogOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [optimisticError, setOptimisticError] = useState<string | null>(null)
  const [tab, setTab] = useState(0)

  const load = useCallback(async () => {
    if (!token || !projectId) return
    setLoading(true)
    setError(null)
    try {
      const [proj, taskList] = await Promise.all([
        api.getProject(token, projectId),
        api.listTasks(token, projectId, {
          status: filterStatus || undefined,
          assignee: filterAssignee || undefined,
        }),
      ])
      setProject(proj)
      setTasks(taskList.tasks)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load project')
    } finally {
      setLoading(false)
    }
  }, [token, projectId, filterStatus, filterAssignee])

  useEffect(() => {
    void load()
  }, [load])

  const assigneeOptions = useMemo(() => {
    const ids = new Set<string>()
    if (user) ids.add(user.id)
    for (const t of tasks) {
      if (t.assignee_id) ids.add(t.assignee_id)
    }
    return Array.from(ids).map((id) => ({
      id,
      label: id === user?.id ? `${user.name} (you)` : `User ${id.slice(0, 8)}…`,
    }))
  }, [tasks, user])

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

  async function handleStatusChange(task: Task, newStatus: TaskStatus) {
    if (!token || task.status === newStatus) return
    const snapshot = tasks
    setOptimisticError(null)
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: newStatus } : t)),
    )
    try {
      const updated = await api.updateTask(token, task.id, {
        status: newStatus,
      })
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)))
    } catch {
      setTasks(snapshot)
      setOptimisticError('Could not update status. Try again.')
    }
  }

  function openNewTask() {
    setEditingTask(null)
    setTaskDialogOpen(true)
  }

  function openEditTask(t: Task) {
    setEditingTask(t)
    setTaskDialogOpen(true)
  }

  if (!projectId) {
    return <Alert severity="error">Missing project</Alert>
  }

  if (loading && !project) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress />
      </Box>
    )
  }

  if (error && !project) {
    return (
      <Alert severity="error">
        {error}{' '}
        <Button component={RouterLink} to="/projects">
          Back to projects
        </Button>
      </Alert>
    )
  }

  const statusTabs: TaskStatus[] = ['todo', 'in_progress', 'done']
  const tabStatus = statusTabs[tab] ?? 'todo'
  const visibleTasks =
    filterStatus === ALL && filterAssignee === ALL
      ? grouped[tabStatus]
      : tasks

  return (
    <Box>
      <Button component={RouterLink} to="/projects" sx={{ mb: 2 }}>
        ← Projects
      </Button>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: 2,
          mb: 2,
        }}
      >
        <Box>
          <Typography variant="h4" component="h1" gutterBottom>
            {project?.name ?? '…'}
          </Typography>
          {project?.description ? (
            <Typography color="text.secondary">{project.description}</Typography>
          ) : null}
        </Box>
        <Button variant="contained" onClick={openNewTask}>
          Add task
        </Button>
      </Box>

      {error && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {optimisticError && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setOptimisticError(null)}>
          {optimisticError}
        </Alert>
      )}

      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 2,
          mb: 2,
          alignItems: 'center',
        }}
      >
        <FormControl size="small" sx={{ minWidth: 160 }}>
          <InputLabel id="filter-status">Status filter</InputLabel>
          <Select
            labelId="filter-status"
            label="Status filter"
            value={filterStatus}
            onChange={(e) =>
              setFilterStatus(e.target.value as TaskStatus | typeof ALL)
            }
          >
            <MenuItem value={ALL}>All statuses</MenuItem>
            <MenuItem value="todo">todo</MenuItem>
            <MenuItem value="in_progress">in progress</MenuItem>
            <MenuItem value="done">done</MenuItem>
          </Select>
        </FormControl>
        <FormControl size="small" sx={{ minWidth: 200 }}>
          <InputLabel id="filter-assignee">Assignee</InputLabel>
          <Select
            labelId="filter-assignee"
            label="Assignee"
            value={filterAssignee}
            onChange={(e) => setFilterAssignee(e.target.value)}
          >
            <MenuItem value={ALL}>Anyone</MenuItem>
            {assigneeOptions.map((o) => (
              <MenuItem key={o.id} value={o.id}>
                {o.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      {filterStatus === ALL && filterAssignee === ALL ? (
        <>
          <Tabs
            value={tab}
            onChange={(_, v) => setTab(v)}
            sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}
          >
            <Tab label={`To do (${grouped.todo.length})`} />
            <Tab label={`In progress (${grouped.in_progress.length})`} />
            <Tab label={`Done (${grouped.done.length})`} />
          </Tabs>
          <TaskTable
            tasks={visibleTasks}
            onEdit={openEditTask}
            onStatusChange={handleStatusChange}
          />
        </>
      ) : (
        <TaskTable
          tasks={visibleTasks}
          onEdit={openEditTask}
          onStatusChange={handleStatusChange}
        />
      )}

      {visibleTasks.length === 0 && !loading && (
        <Card variant="outlined" sx={{ mt: 2 }}>
          <CardContent>
            <Typography color="text.secondary">
              No tasks match the current filters.
            </Typography>
          </CardContent>
        </Card>
      )}

      {token && (
        <TaskDialog
          open={taskDialogOpen}
          onClose={() => setTaskDialogOpen(false)}
          token={token}
          projectId={projectId}
          task={editingTask}
          assigneeOptions={assigneeOptions}
          onSaved={() => {
            void load()
          }}
        />
      )}
    </Box>
  )
}

function TaskTable({
  tasks,
  onEdit,
  onStatusChange,
}: {
  tasks: Task[]
  onEdit: (t: Task) => void
  onStatusChange: (t: Task, s: TaskStatus) => void
}) {
  return (
    <Table size="small">
      <TableHead>
        <TableRow>
          <TableCell>Title</TableCell>
          <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
            Priority
          </TableCell>
          <TableCell>Status</TableCell>
          <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>
            Due
          </TableCell>
          <TableCell align="right">Actions</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {tasks.map((t) => (
          <TableRow key={t.id}>
            <TableCell>
              <Typography sx={{ fontWeight: 600 }}>{t.title}</Typography>
              {t.description ? (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: 'block' }}
                >
                  {t.description}
                </Typography>
              ) : null}
            </TableCell>
            <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>
              {t.priority}
            </TableCell>
            <TableCell>
              <Select
                size="small"
                value={t.status}
                onChange={(e) =>
                  onStatusChange(t, e.target.value as TaskStatus)
                }
              >
                <MenuItem value="todo">todo</MenuItem>
                <MenuItem value="in_progress">in progress</MenuItem>
                <MenuItem value="done">done</MenuItem>
              </Select>
            </TableCell>
            <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>
              {t.due_date ?? '—'}
            </TableCell>
            <TableCell align="right">
              <Button size="small" onClick={() => onEdit(t)}>
                Edit
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
