import type { Response } from 'express'

export type ApiSuccessBody<T = unknown> = {
  success: true
  message: string
  data: T
}

/** Non-validation failures (401 / 403 / 404 / 400 DB / 409 / 500): assignment-shaped `{ error }`. */
export type ApiSpecErrorBody = {
  error: string
}

/** Validation failures (HTTP 400): flat body with `fields`. */
export type ApiValidationErrorBody = {
  error: string
  fields: Record<string, string>
}

export function sendSuccess<T>(res: Response, statusCode: number, message: string, data: T): void {
  const body: ApiSuccessBody<T> = { success: true, message, data }
  res.status(statusCode).json(body)
}

/** Spec: `{ "error": "unauthorized" | "forbidden" | "not found" | ... }` (no `success` envelope). */
export function sendSpecError(res: Response, statusCode: number, error: string): void {
  const body: ApiSpecErrorBody = { error }
  res.status(statusCode).json(body)
}

export function sendValidationError(
  res: Response,
  statusCode: number,
  message: string,
  fields: Record<string, string>,
): void {
  const body: ApiValidationErrorBody = { error: message, fields }
  res.status(statusCode).json(body)
}
