import { useEffect, useState } from 'react'
import { Modal } from '../libs/ui/Modal'
import { Button } from '../libs/ui/Button'
import { FieldGroup, FieldError, Input, Label } from '../libs/ui/Input'
import { TextArea } from '../libs/ui/TextArea'
import { Select } from '../libs/ui/Select'
import { Alert } from '../libs/ui/Alert'
import { validateTaskTitle } from '../lib/validation'
import {
  createTask,
  deleteTask,
  MockApiError,
  updateTask,
} from '../mock/mockApi'
import type { Task, TaskPriority, TaskStatus, UserPublic } from '../mock/types'

type Props = {
  open: boolean
  onClose: () => void
  token: string
  projectId: string
  task: Task | null
  users: UserPublic[]
  onSaved: () => void
}

const STATUSES: TaskStatus[] = ['todo', 'in_progress', 'done']
const PRIORITIES: TaskPriority[] = ['low', 'medium', 'high']

export function TaskFormModal({
  open,
  onClose,
  token,
  projectId,
  task,
  users,
  onSaved,
}: Props) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<TaskStatus>('todo')
  const [priority, setPriority] = useState<TaskPriority>('medium')
  const [assigneeId, setAssigneeId] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) return
    setError(null)
    setFieldErrors({})
    if (task) {
      setTitle(task.title)
      setDescription(task.description ?? '')
      setStatus(task.status)
      setPriority(task.priority)
      setAssigneeId(task.assignee_id ?? '')
      setDueDate(task.due_date ?? '')
    } else {
      setTitle('')
      setDescription('')
      setStatus('todo')
      setPriority('medium')
      setAssigneeId('')
      setDueDate('')
    }
  }, [open, task])

  function handleClose() {
    if (!loading) onClose()
  }

  async function handleSave() {
    setError(null)
    const v = validateTaskTitle(title)
    if (v) {
      setFieldErrors(v)
      return
    }
    setFieldErrors({})
    setLoading(true)
    try {
      if (task) {
        await updateTask(token, task.id, {
          title: title.trim(),
          description: description.trim() || null,
          status,
          priority,
          assignee_id: assigneeId || null,
          due_date: dueDate || null,
        })
      } else {
        await createTask(token, projectId, {
          title: title.trim(),
          description: description.trim() || undefined,
          status,
          priority,
          assignee_id: assigneeId || null,
          due_date: dueDate || null,
        })
      }
      onSaved()
      onClose()
    } catch (err) {
      if (err instanceof MockApiError) {
        if (err.fields) setFieldErrors(err.fields)
        setError(err.message)
      } else {
        setError('Could not save task')
      }
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete() {
    if (!task) return
    if (!window.confirm('Delete this task?')) return
    setLoading(true)
    setError(null)
    try {
      await deleteTask(token, task.id)
      onSaved()
      onClose()
    } catch (err) {
      if (err instanceof MockApiError) {
        setError(err.message)
      } else {
        setError('Could not delete')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={task ? 'Edit task' : 'New task'}
      footer={
        <>
          {task ? (
            <span style={{ marginRight: 'auto' }}>
              <Button
                type="button"
                $variant="danger"
                onClick={() => void handleDelete()}
                disabled={loading}
              >
                Delete
              </Button>
            </span>
          ) : null}
          <Button type="button" $variant="secondary" onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="button" onClick={() => void handleSave()} disabled={loading}>
            {loading ? 'Saving…' : 'Save'}
          </Button>
        </>
      }
    >
      {error && (
        <Alert $tone="error" style={{ marginBottom: 16 }}>
          {error}
        </Alert>
      )}
      <FieldGroup>
        <Label htmlFor="task-title">Title</Label>
        <Input
          id="task-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        {fieldErrors.title && <FieldError>{fieldErrors.title}</FieldError>}
      </FieldGroup>
      <FieldGroup>
        <Label htmlFor="task-desc">Description</Label>
        <TextArea
          id="task-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
        />
      </FieldGroup>
      <FieldGroup>
        <Label htmlFor="task-status">Status</Label>
        <Select
          id="task-status"
          value={status}
          onChange={(e) => setStatus(e.target.value as TaskStatus)}
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace('_', ' ')}
            </option>
          ))}
        </Select>
      </FieldGroup>
      <FieldGroup>
        <Label htmlFor="task-priority">Priority</Label>
        <Select
          id="task-priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value as TaskPriority)}
        >
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </Select>
      </FieldGroup>
      <FieldGroup>
        <Label htmlFor="task-assignee">Assignee</Label>
        <Select
          id="task-assignee"
          value={assigneeId}
          onChange={(e) => setAssigneeId(e.target.value)}
        >
          <option value="">Unassigned</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </Select>
      </FieldGroup>
      <FieldGroup>
        <Label htmlFor="task-due">Due date</Label>
        <Input
          id="task-due"
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
        />
      </FieldGroup>
    </Modal>
  )
}
