export type FieldErrors = Record<string, string>

export const PROJECT_NAME_MAX_LEN = 100
export const PROJECT_DESCRIPTION_MAX_LEN = 350

export const PROJECT_DESCRIPTION_MAX_MSG = `Max characters limit reached.`

/** Allowed: letters, numbers, spaces, hyphen, underscore, period (after trim). */
const PROJECT_NAME_CHARS = /^[a-zA-Z0-9._ -]+$/

export const PROJECT_NAME_INVALID_CHARS_MSG =
  'Special characters are not allowed. Please use Alphanumerics, spaces, hyphens, or underscores.'

export const PROJECT_NAME_DUPLICATE_MSG = 'This name is already in use.'

/** Name rules only (no uniqueness). `nameTrimmed` should already be trimmed. */
export function getProjectNameValidationError(nameTrimmed: string): string | null {
  if (!nameTrimmed) {
    return 'Required'
  }
  if (nameTrimmed.length > PROJECT_NAME_MAX_LEN) {
    return `Max ${PROJECT_NAME_MAX_LEN} characters.`
  }
  if (!PROJECT_NAME_CHARS.test(nameTrimmed)) {
    return PROJECT_NAME_INVALID_CHARS_MSG
  }
  if (nameTrimmed.startsWith('-') || nameTrimmed.startsWith('.')) {
    return "Can't start with - or ."
  }
  if (nameTrimmed.endsWith('-') || nameTrimmed.endsWith('.')) {
    return "Can't end with - or ."
  }
  if (nameTrimmed.includes('..')) {
    return "Can't use .."
  }
  return null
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
  if (!input.email.trim()) f.email = 'is required'
  if (!input.password) f.password = 'is required'
  return Object.keys(f).length ? f : null
}

export function validateRegister(input: {
  name: string
  email: string
  password: string
}): FieldErrors | null {
  const f: FieldErrors = {}
  if (!input.name.trim()) f.name = 'is required'
  if (!input.email.trim()) f.email = 'is required'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    f.email = 'must be a valid email'
  }
  if (!input.password) f.password = 'is required'
  else if (input.password.length < 6) f.password = 'must be at least 6 characters'
  return Object.keys(f).length ? f : null
}

export function validateTaskTitle(title: string): FieldErrors | null {
  const f: FieldErrors = {}
  if (!title.trim()) f.title = 'is required'
  return Object.keys(f).length ? f : null
}
