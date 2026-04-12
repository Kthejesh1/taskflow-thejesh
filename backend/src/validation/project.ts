/** Mirrors frontend/src/lib/validation.ts */

export const PROJECT_NAME_MAX_LEN = 100
export const PROJECT_DESCRIPTION_MAX_LEN = 350

const PROJECT_NAME_CHARS = /^[a-zA-Z0-9._ -]+$/

export const PROJECT_NAME_INVALID_CHARS_MSG =
  'Special characters are not allowed. Please use Alphanumerics, spaces, hyphens, or underscores.'

export const PROJECT_NAME_DUPLICATE_MSG = 'This name is already in use.'

export const PROJECT_DESCRIPTION_MAX_MSG = 'Max characters limit reached.'

export function getProjectNameValidationError(nameTrimmed: string): string | null {
  if (!nameTrimmed) {
    return 'Name is required'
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
