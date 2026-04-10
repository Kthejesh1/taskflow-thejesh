export type FieldErrors = Record<string, string>

export function validateRegister(input: {
  name: string
  email: string
  password: string
}): FieldErrors | null {
  const fields: FieldErrors = {}
  if (!input.name.trim()) fields.name = 'is required'
  if (!input.email.trim()) fields.email = 'is required'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim()))
    fields.email = 'must be a valid email'
  if (!input.password) fields.password = 'is required'
  else if (input.password.length < 6)
    fields.password = 'must be at least 6 characters'
  return Object.keys(fields).length ? fields : null
}

export function validateLogin(input: {
  email: string
  password: string
}): FieldErrors | null {
  const fields: FieldErrors = {}
  if (!input.email.trim()) fields.email = 'is required'
  if (!input.password) fields.password = 'is required'
  return Object.keys(fields).length ? fields : null
}

export function validateProject(input: { name: string }): FieldErrors | null {
  const fields: FieldErrors = {}
  if (!input.name.trim()) fields.name = 'is required'
  return Object.keys(fields).length ? fields : null
}

export function validateTaskTitle(title: string): FieldErrors | null {
  const fields: FieldErrors = {}
  if (!title.trim()) fields.title = 'is required'
  return Object.keys(fields).length ? fields : null
}
