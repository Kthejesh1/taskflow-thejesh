import type { Response } from 'express'

export type ApiSuccessBody<T = unknown> = {
  success: true
  message: string
  data: T
}

export type ApiErrorBody = {
  success: false
  message: string
  data: Record<string, unknown> | null
}

/** Validation failures (HTTP 400): flat body, no success envelope. */
export type ApiValidationErrorBody = {
  error: string
  fields: Record<string, string>
}

export function sendSuccess<T>(res: Response, statusCode: number, message: string, data: T): void {
  const body: ApiSuccessBody<T> = { success: true, message, data }
  res.status(statusCode).json(body)
}

export function sendError(
  res: Response,
  statusCode: number,
  message: string,
  data: Record<string, unknown> | null = null,
): void {
  const body: ApiErrorBody = { success: false, message, data }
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
