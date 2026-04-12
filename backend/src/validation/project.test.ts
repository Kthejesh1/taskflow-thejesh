import { describe, expect, it } from 'vitest'
import {
  getProjectDescriptionValidationError,
  getProjectNameValidationError,
} from './project.js'

describe('getProjectNameValidationError', () => {
  it('allows alphanumerics spaces hyphen underscore', () => {
    expect(getProjectNameValidationError('My Project-1')).toBeNull()
  })
  it('rejects at sign', () => {
    expect(getProjectNameValidationError('bad@name')).not.toBeNull()
  })
})

describe('getProjectDescriptionValidationError', () => {
  it('allows empty', () => {
    expect(getProjectDescriptionValidationError('')).toBeNull()
  })
  it('rejects line breaks', () => {
    expect(getProjectDescriptionValidationError('a\nb')).not.toBeNull()
  })
})
