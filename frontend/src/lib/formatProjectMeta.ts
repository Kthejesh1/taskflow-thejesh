/** Short locale date for project cards (e.g. Apr 12, 2026). */
export function formatProjectCreatedAt(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(d)
}

export function projectCreatedByLabel(
  ownerId: string,
  ownerName: string | undefined,
  currentUserId: string | null | undefined,
): string {
  if (currentUserId && ownerId === currentUserId) {
    return 'Created by you'
  }
  return `Created by ${ownerName?.trim() || 'Unknown'}`
}
