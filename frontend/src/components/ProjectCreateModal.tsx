/** Modal for new project: live name/description validation and duplicate-name check against current list. */
import { useState } from 'react'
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
import { ApiError, createProjectApi } from '../api/apiService'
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
  onCreated: () => void
}

export function ProjectCreateModal({
  open,
  onClose,
  token,
  existingNamesLowercase,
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
      await createProjectApi(token, {
        name: name.trim(),
        description: description.trim() || undefined,
      })
      onCreated()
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
            {saving ? 'Creating…' : 'Create'}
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
