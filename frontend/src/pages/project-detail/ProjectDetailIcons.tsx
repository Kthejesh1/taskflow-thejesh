import type { IconChevronProps } from './projectDetailTypes'

export function IconTaskFilters() {
  return (
    <svg width="1.375rem" height="1.375rem" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 2v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function IconChevron({ direction }: IconChevronProps) {
  return (
    <svg
      width="0.875rem"
      height="0.875rem"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
      style={{
        transform: direction === 'up' ? undefined : 'rotate(180deg)',
        flexShrink: 0,
      }}
    >
      <path d="M12 8l-6 6h12l-6-6z" />
    </svg>
  )
}
