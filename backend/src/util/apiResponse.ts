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
