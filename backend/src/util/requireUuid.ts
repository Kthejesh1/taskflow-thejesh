import { validationError } from '../errors.js'
import { isUuid } from './isUuid.js'

/** Throws `validation failed` if the value is not a non-empty UUID string. */
export function requireUuid(value: string | undefined, fieldName: string): asserts value is string {
  if (value == null || value === '' || !isUuid(value)) {
    throw validationError({ [fieldName]: 'must be a valid id' })
  }
}
