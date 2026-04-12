/**
 * Create/edit task form. Uses `SidePanel` (full-height drawer) for layout; validation matches project rules.
 */
import { useEffect, useState } from 'react'
import styled from 'styled-components'
import { SidePanel } from '../libs/ui/SidePanel'
import { Button } from '../libs/ui/Button'
import { FieldGroup, FieldError, Input, Label, RequiredMark } from '../libs/ui/Input'
import { TextArea } from '../libs/ui/TextArea'
import { Select } from '../libs/ui/Select'
import { Alert } from '../libs/ui/Alert'
import {
  PROJECT_DESCRIPTION_MAX_LEN,
  getProjectDescriptionLiveIssue,
  getTaskTitleLiveIssue,
  isTaskTitleSaveReady,
  TASK_TITLE_MAX_LEN,
  validateTaskForm,
} from '../lib/validation'
import {
  ApiError,
  createTaskApi,
  deleteTaskApi,
  updateTaskApi,
} from '../api/apiService'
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

const CharCount = styled.p`
  margin: ${({ theme }) => `${theme.space.xs} 0 0`};
  font-size: 0.75rem;
  line-height: 1.4;
  color: ${({ theme }) => theme.colors.textMuted};
  text-align: right;
`

const DescriptionField = styled(TextArea)`
  min-height: 6.5rem;
  line-height: 1.5;
  resize: vertical;
`

const TitleFieldBlock = styled.div`
  position: relative;
  margin-bottom: ${({ theme }) => theme.space.md};
  padding-bottom: 0.5rem;
`

const TitleErrorSlot = styled.div`
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1rem;
  height: 1.5rem;
  display: flex;
  align-items: flex-start;
  overflow-y: auto;
`

const TitleFieldError = styled(FieldError)`
  margin-top: 0;
`

const DescFieldBlock = styled.div`
  position: relative;
  padding-bottom: 0.5rem;
`

const DescErrorSlot = styled.div`
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1rem;
  height: 1.5rem;
  display: flex;
  align-items: flex-start;
  overflow-y: auto;
`

const DescFieldError = styled(FieldError)`
  margin-top: 0;
`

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

  function setDescriptionSingleLine(value: string) {
    const flat = value.replace(/[\r\n]+/g, ' ')
    setDescription(flat.slice(0, PROJECT_DESCRIPTION_MAX_LEN))
  }

  const liveTitleIssue = getTaskTitleLiveIssue(title)
  const titleErrorMessage = liveTitleIssue ?? fieldErrors.title ?? null
  const liveDescIssue = getProjectDescriptionLiveIssue(description)
  const descErrorMessage = liveDescIssue ?? fieldErrors.description ?? null
  const canSave = isTaskTitleSaveReady(title)

  async function handleSave() {
    setError(null)
    const v = validateTaskForm(title, description)
    if (v) {
      setFieldErrors(v)
      return
    }
    setFieldErrors({})
    setLoading(true)
    try {
      if (task) {
        await updateTaskApi(token, task.id, {
          title: title.trim(),
          description: description.trim() || null,
          status,
          priority,
          assignee_id: assigneeId || null,
          due_date: dueDate || null,
        })
      } else {
        await createTaskApi(token, projectId, {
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
      if (err instanceof ApiError) {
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
      await deleteTaskApi(token, task.id)
      onSaved()
      onClose()
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message)
      } else {
        setError('Could not delete task')
      }
    } finally {
      setLoading(false)
    }
  }

  const showTitleError =
    titleErrorMessage && (title.trim().length > 0 || Boolean(fieldErrors.title))

  return (
    <SidePanel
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
          <Button
            type="button"
            onClick={() => void handleSave()}
            disabled={loading || !canSave}
          >
            {loading ? 'Saving…' : 'Save'}
          </Button>
        </>
      }
    >
      {error && (
        <Alert $tone="error" style={{ marginBottom: '1rem' }}>
          {error}
        </Alert>
      )}
      <TitleFieldBlock>
        <Label htmlFor="task-title">
          Title
          <RequiredMark aria-hidden>*</RequiredMark>
        </Label>
        <Input
          id="task-title"
          value={title}
          placeholder="e.g. Draft release notes"
          maxLength={TASK_TITLE_MAX_LEN}
          onChange={(e) => {
            setTitle(e.target.value)
            setFieldErrors((prev) => {
              if (!prev.title) return prev
              const next = { ...prev }
              delete next.title
              return next
            })
          }}
          aria-invalid={Boolean(showTitleError)}
          aria-describedby={
            showTitleError ? 'task-title-error' : undefined
          }
        />
        <TitleErrorSlot>
          {showTitleError && (
            <TitleFieldError id="task-title-error" role="alert">
              {titleErrorMessage}
            </TitleFieldError>
          )}
        </TitleErrorSlot>
      </TitleFieldBlock>
      <FieldGroup>
        <Label htmlFor="task-desc">Description (optional)</Label>
        <DescFieldBlock>
          <DescriptionField
            id="task-desc"
            value={description}
            placeholder="Add context or acceptance criteria (optional)"
            onChange={(e) => {
              setDescriptionSingleLine(e.target.value)
              setFieldErrors((prev) => {
                if (!prev.description) return prev
                const next = { ...prev }
                delete next.description
                return next
              })
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.preventDefault()
            }}
            maxLength={PROJECT_DESCRIPTION_MAX_LEN}
            rows={4}
            aria-invalid={Boolean(descErrorMessage)}
            aria-describedby={
              [descErrorMessage ? 'task-desc-error' : '', 'task-desc-count']
                .filter(Boolean)
                .join(' ') || undefined
            }
          />
          <DescErrorSlot>
            {descErrorMessage && (
              <DescFieldError id="task-desc-error" role="alert">
                {descErrorMessage}
              </DescFieldError>
            )}
          </DescErrorSlot>
        </DescFieldBlock>
        <CharCount id="task-desc-count" aria-live="polite">
          {description.length} / {PROJECT_DESCRIPTION_MAX_LEN} characters
        </CharCount>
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
    </SidePanel>
  )
}
