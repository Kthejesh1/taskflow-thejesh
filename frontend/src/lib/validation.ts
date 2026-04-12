/**
 * Client-side validation for forms. Project/task field rules align with the backend where possible
 * so users see issues before the request; auth rules are UI-only checks.
 */
export type FieldErrors = Record<string, string>

export const PROJECT_NAME_MAX_LEN = 100
export const PROJECT_DESCRIPTION_MAX_LEN = 350

export const PROJECT_DESCRIPTION_MAX_MSG = `Max characters limit reached.`

/** Allowed: letters, numbers, spaces, hyphen, underscore, period (after trim). */
const PROJECT_NAME_CHARS = /^[a-zA-Z0-9._ -]+$/

export const PROJECT_NAME_INVALID_CHARS_MSG =
  'Special characters are not allowed. Please use Alphanumerics, spaces, hyphens, or underscores.'

export const PROJECT_NAME_DUPLICATE_MSG = 'This name is already in use.'

/** Shared rules for project name and task title (trimmed value). */
function getSingleLineFieldValidationError(
  valueTrimmed: string,
  requiredMessage: string,
  maxLen: number,
): string | null {
  if (!valueTrimmed) {
    return requiredMessage
  }
  if (valueTrimmed.length > maxLen) {
    return `Max ${maxLen} characters.`
  }
  if (!PROJECT_NAME_CHARS.test(valueTrimmed)) {
    return PROJECT_NAME_INVALID_CHARS_MSG
  }
  if (valueTrimmed.startsWith('-') || valueTrimmed.startsWith('.')) {
    return "Can't start with - or ."
  }
  if (valueTrimmed.endsWith('-') || valueTrimmed.endsWith('.')) {
    return "Can't end with - or ."
  }
  if (valueTrimmed.includes('..')) {
    return "Can't use .."
  }
  return null
}

/** Name rules only (no uniqueness). `nameTrimmed` should already be trimmed. */
export function getProjectNameValidationError(nameTrimmed: string): string | null {
  return getSingleLineFieldValidationError(
    nameTrimmed,
    'Name is required',
    PROJECT_NAME_MAX_LEN,
  )
}

export const TASK_TITLE_MAX_LEN = PROJECT_NAME_MAX_LEN

/** Title rules (same character/length rules as project name). */
export function getTaskTitleValidationError(titleTrimmed: string): string | null {
  return getSingleLineFieldValidationError(
    titleTrimmed,
    'Title is required',
    TASK_TITLE_MAX_LEN,
  )
}

/** Optional description: empty / whitespace-only skips checks. */
export function getProjectDescriptionValidationError(description: string): string | null {
  if (!description.trim()) {
    return null
  }
  if (/[\r\n]/.test(description)) {
    return 'No line breaks allowed.'
  }
  if (description.length > PROJECT_DESCRIPTION_MAX_LEN) {
    return PROJECT_DESCRIPTION_MAX_MSG
  }
  return null
}

/** Live hints under the field: at max length, or newline present. */
export function getProjectDescriptionLiveIssue(description: string): string | null {
  if (!description) return null
  if (/[\r\n]/.test(description)) {
    return 'No line breaks allowed.'
  }
  if (description.length >= PROJECT_DESCRIPTION_MAX_LEN) {
    return PROJECT_DESCRIPTION_MAX_MSG
  }
  return null
}

export function validateProjectName(name: string): FieldErrors | null {
  const t = name.trim()
  const err = getProjectNameValidationError(t)
  return err ? { name: err } : null
}

/** Client-side: pass lowercase names of existing projects for this user (case-insensitive match). */
export function validateNewProjectName(
  name: string,
  existingNamesLowercase: Set<string>,
): FieldErrors | null {
  const t = name.trim()
  const rules = validateProjectName(name)
  if (rules) return rules
  if (existingNamesLowercase.has(t.toLowerCase())) {
    return {
      name: PROJECT_NAME_DUPLICATE_MSG,
    }
  }
  return null
}

/** Live validation while typing: no message if name is empty/whitespace-only. */
export function getProjectNameLiveIssue(
  name: string,
  existingNamesLowercase: Set<string>,
): string | null {
  const t = name.trim()
  if (!t) return null
  const err = getProjectNameValidationError(t)
  if (err) return err
  if (existingNamesLowercase.has(t.toLowerCase())) {
    return PROJECT_NAME_DUPLICATE_MSG
  }
  return null
}

export function isProjectNameCreateReady(
  name: string,
  existingNamesLowercase: Set<string>,
): boolean {
  const t = name.trim()
  if (!t) return false
  return getProjectNameLiveIssue(name, existingNamesLowercase) === null
}

export function validateProjectDescriptionField(description: string): FieldErrors | null {
  const err = getProjectDescriptionValidationError(description)
  return err ? { description: err } : null
}

export function validateProjectCreateForm(
  name: string,
  description: string,
  existingNamesLowercase: Set<string>,
): FieldErrors | null {
  const f: FieldErrors = {}
  const nameErr = validateNewProjectName(name, existingNamesLowercase)
  if (nameErr) Object.assign(f, nameErr)
  const descErr = validateProjectDescriptionField(description)
  if (descErr) Object.assign(f, descErr)
  return Object.keys(f).length ? f : null
}

export function validateLogin(input: {
  email: string
  password: string
}): FieldErrors | null {
  const f: FieldErrors = {}
  if (!input.email.trim()) f.email = 'Email is required'
  if (!input.password) f.password = 'Password is required'
  return Object.keys(f).length ? f : null
}

export function validateRegister(input: {
  name: string
  email: string
  password: string
}): FieldErrors | null {
  const f: FieldErrors = {}
  if (!input.name.trim()) f.name = 'Name is required'
  if (!input.email.trim()) f.email = 'Email is required'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    f.email = 'Enter a valid email address'
  }
  if (!input.password) f.password = 'Password is required'
  else if (input.password.length < 6) f.password = 'Password must be at least 6 characters'
  return Object.keys(f).length ? f : null
}

export function validateTaskTitleField(title: string): FieldErrors | null {
  const err = getTaskTitleValidationError(title.trim())
  return err ? { title: err } : null
}

export function validateTaskForm(title: string, description: string): FieldErrors | null {
  const f: FieldErrors = {}
  const titleErr = validateTaskTitleField(title)
  if (titleErr) Object.assign(f, titleErr)
  const descErr = validateProjectDescriptionField(description)
  if (descErr) Object.assign(f, descErr)
  return Object.keys(f).length ? f : null
}

/** Live validation while typing: no message if title is empty/whitespace-only. */
export function getTaskTitleLiveIssue(title: string): string | null {
  const t = title.trim()
  if (!t) return null
  return getTaskTitleValidationError(t)
}

export function isTaskTitleSaveReady(title: string): boolean {
  const t = title.trim()
  if (!t) return false
  return getTaskTitleLiveIssue(title) === null
}
