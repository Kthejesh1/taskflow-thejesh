/** Modal for creating a project or editing one (owner): shared validation and duplicate-name rules. */
import { useEffect, useState } from 'react'
import styled from 'styled-components'
import { Modal } from '../libs/ui/Modal'
import { Button } from '../libs/ui/Button'
import { FieldGroup, FieldError, Input, Label, RequiredMark } from '../libs/ui/Input'
import { TextArea } from '../libs/ui/TextArea'
import { Alert } from '../libs/ui/Alert'
import {
  PROJECT_DESCRIPTION_MAX_LEN,
  PROJECT_NAME_MAX_LEN,
  getProjectDescriptionLiveIssue,
  getProjectNameLiveIssue,
  isProjectNameCreateReady,
  validateProjectCreateForm,
} from '../lib/validation'
import { ApiError, createProjectApi, updateProjectApi } from '../api/apiService'
import type { Project } from '../mock/types'
const CharCount = styled.p`
  margin: ${({ theme }) => `${theme.space.xs} 0 0`};
  font-size: 0.75rem;
  line-height: 1.4;
  color: ${({ theme }) => theme.colors.textMuted};
  text-align: right;
`

/** Taller area for long descriptions; text still must stay a single logical line (no line breaks). */
const DescriptionField = styled(TextArea)`
  min-height: 9.5rem;
  line-height: 1.5;
  resize: vertical;
`

/** Reserves space so the modal height does not jump when name validation toggles. */
const NameFieldBlock = styled.div`
  position: relative;
  margin-bottom: ${({ theme }) => theme.space.md};
  padding-bottom: 0.5rem;
`

const NameErrorSlot = styled.div`
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1rem;
  height: 1.5rem;
  display: flex;
  align-items: flex-start;
  overflow-y: auto;
`

const NameFieldError = styled(FieldError)`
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

type Props = {
  open: boolean
  onClose: () => void
  token: string
  /** Lowercased names of projects the user already has (for case-insensitive uniqueness). */
  existingNamesLowercase: Set<string>
  /** When set, modal PATCHes this project instead of creating. */
  projectToEdit?: Project | null
  onSaved: () => void
}

export function ProjectCreateModal({
  open,
  onClose,
  token,
  existingNamesLowercase,
  projectToEdit = null,
  onSaved,
}: Props) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const isEdit = Boolean(projectToEdit)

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

  useEffect(() => {
    if (!open) return
    if (projectToEdit) {
      setName(projectToEdit.name)
      setDescription(projectToEdit.description ?? '')
    } else {
      setName('')
      setDescription('')
    }
    setFieldErrors({})
    setError(null)
    /* eslint-disable-next-line react-hooks/exhaustive-deps -- re-sync only when dialog opens or edited project id changes */
  }, [open, projectToEdit?.id])

  function setDescriptionSingleLine(value: string) {
    const flat = value.replace(/[\r\n]+/g, ' ')
    setDescription(flat.slice(0, PROJECT_DESCRIPTION_MAX_LEN))
  }

  const liveNameIssue = getProjectNameLiveIssue(name, existingNamesLowercase)
  const nameErrorMessage = liveNameIssue ?? fieldErrors.name ?? null
  const liveDescIssue = getProjectDescriptionLiveIssue(description)
  const descErrorMessage = liveDescIssue ?? fieldErrors.description ?? null
  const canCreate = isProjectNameCreateReady(name, existingNamesLowercase)
  const showNameError =
    nameErrorMessage && (name.trim().length > 0 || Boolean(fieldErrors.name))

  async function handleSave() {
    setError(null)
    const v = validateProjectCreateForm(name, description, existingNamesLowercase)
    if (v) {
      setFieldErrors(v)
      return
    }
    setFieldErrors({})
    setSaving(true)
    try {
      if (projectToEdit) {
        await updateProjectApi(token, projectToEdit.id, {
          name: name.trim(),
          description: description.trim() ? description.trim() : null,
        })
      } else {
        await createProjectApi(token, {
          name: name.trim(),
          description: description.trim() || undefined,
        })
      }
      onSaved()
      reset()
      onClose()
    } catch (e: unknown) {
      if (e instanceof ApiError) {
        const apiErr = e
        if (apiErr.fields) {
          const extra = apiErr.fields
          setFieldErrors((prev) => ({ ...prev, ...extra }))
        }
        setError(apiErr.message)
      } else {
        setError(isEdit ? 'Could not update project' : 'Could not create project')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={isEdit ? 'Edit project' : 'New project'}
      size="lg"
      footer={
        <>
          <Button type="button" $variant="secondary" onClick={handleClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving || !canCreate}
          >
            {saving ? (isEdit ? 'Saving…' : 'Creating…') : isEdit ? 'Save' : 'Create'}
          </Button>
        </>
      }
    >
      {error && (
        <Alert $tone="error" style={{ marginBottom: '1rem' }}>
          {error}
        </Alert>
      )}
      <NameFieldBlock>
        <Label htmlFor="proj-name">
          Name
          <RequiredMark aria-hidden>*</RequiredMark>
        </Label>
        <Input
          id="proj-name"
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setFieldErrors((prev) => {
              if (!prev.name) return prev
              const next = { ...prev }
              delete next.name
              return next
            })
          }}
          placeholder="e.g. Website redesign"
          maxLength={PROJECT_NAME_MAX_LEN}
          autoComplete="on"
          aria-invalid={Boolean(showNameError)}
          aria-describedby={showNameError ? 'proj-name-error' : undefined}
        />
        <NameErrorSlot>
          {showNameError && (
            <NameFieldError id="proj-name-error" role="alert">
              {nameErrorMessage}
            </NameFieldError>
          )}
        </NameErrorSlot>
      </NameFieldBlock>
      <FieldGroup>
        <Label htmlFor="proj-desc">Description</Label>
        <DescFieldBlock>
          <DescriptionField
            id="proj-desc"
            value={description}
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
            rows={6}
            placeholder="Goals, scope, or links (optional)"
            aria-invalid={Boolean(descErrorMessage)}
            aria-describedby={
              [descErrorMessage ? 'proj-desc-error' : '', 'proj-desc-count']
                .filter(Boolean)
                .join(' ') || undefined
            }
          />
          <DescErrorSlot>
            {descErrorMessage && (
              <DescFieldError id="proj-desc-error" role="alert">
                {descErrorMessage}
              </DescFieldError>
            )}
          </DescErrorSlot>
        </DescFieldBlock>
        <CharCount id="proj-desc-count" aria-live="polite">
          {description.length} / {PROJECT_DESCRIPTION_MAX_LEN} characters
        </CharCount>
      </FieldGroup>
    </Modal>
  )
}
