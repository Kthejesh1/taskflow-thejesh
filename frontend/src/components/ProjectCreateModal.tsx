import { useState } from 'react'
import { Modal } from '../libs/ui/Modal'
import { Button } from '../libs/ui/Button'
import { FieldGroup, FieldError, Input, Label } from '../libs/ui/Input'
import { TextArea } from '../libs/ui/TextArea'
import { Alert } from '../libs/ui/Alert'
import { validateProjectName } from '../lib/validation'
import { createProject, MockApiError } from '../mock/mockApi'
import type { Project } from '../mock/types'

type Props = {
  open: boolean
  onClose: () => void
  token: string
  onCreated: (p: Project) => void
}

export function ProjectCreateModal({
  open,
  onClose,
  token,
  onCreated,
}: Props) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function reset() {
    setName('')
    setDescription('')
    setFieldErrors({})
    setError(null)
  }

  function handleClose() {
    if (!saving) {
      reset()
      onClose()
    }
  }

  async function handleSave() {
    setError(null)
    const v = validateProjectName(name)
    if (v) {
      setFieldErrors(v)
      return
    }
    setFieldErrors({})
    setSaving(true)
    try {
      const p = await createProject(token, {
        name: name.trim(),
        description: description.trim() || undefined,
      })
      onCreated(p)
      reset()
      onClose()
    } catch (err) {
      if (err instanceof MockApiError) {
        if (err.fields) setFieldErrors(err.fields)
        setError(err.message)
      } else {
        setError('Could not create project')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="New project"
      footer={
        <>
          <Button type="button" $variant="secondary" onClick={handleClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="button" onClick={() => void handleSave()} disabled={saving}>
            {saving ? 'Creating…' : 'Create'}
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
        <Label htmlFor="proj-name">Name</Label>
        <Input
          id="proj-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        {fieldErrors.name && <FieldError>{fieldErrors.name}</FieldError>}
      </FieldGroup>
      <FieldGroup>
        <Label htmlFor="proj-desc">Description (optional)</Label>
        <TextArea
          id="proj-desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
        />
      </FieldGroup>
    </Modal>
  )
}
