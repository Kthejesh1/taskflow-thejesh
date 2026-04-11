export type FieldErrors = Record<string, string>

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

export function validateProjectName(name: string): FieldErrors | null {
  const f: FieldErrors = {}
  if (!name.trim()) f.name = 'is required'
  return Object.keys(f).length ? f : null
}

export function validateTaskTitle(title: string): FieldErrors | null {
  const f: FieldErrors = {}
  if (!title.trim()) f.title = 'is required'
  return Object.keys(f).length ? f : null
}
