/** Shared `page` / `limit` parsing and safe page clamping for list endpoints. */

export type ParsedPagination = {
  requestedPage: number
  limit: number
}

export function parsePaginationQuery(
  rawPage: unknown,
  rawLimit: unknown,
  defaultLimit: number,
  maxLimit: number,
): ParsedPagination {
  let requestedPage = parseInt(String(rawPage ?? '1'), 10)
  if (!Number.isFinite(requestedPage) || requestedPage < 1) requestedPage = 1

  let limit = parseInt(String(rawLimit ?? String(defaultLimit)), 10)
  if (!Number.isFinite(limit) || limit < 1) limit = defaultLimit
  limit = Math.min(maxLimit, limit)

  return { requestedPage, limit }
}

/** Clamp page into [1, totalPages] and return 0-based offset. */
export function clampPageAndOffset(
  requestedPage: number,
  total: number,
  limit: number,
): { page: number; offset: number } {
  const totalPages = total <= 0 ? 1 : Math.ceil(total / limit)
  const page = Math.min(Math.max(1, requestedPage), totalPages)
  return { page, offset: (page - 1) * limit }
}
