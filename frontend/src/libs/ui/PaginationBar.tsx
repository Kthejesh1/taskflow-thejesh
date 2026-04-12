import { useEffect, useId, useState } from 'react'
import styled, { useTheme } from 'styled-components'
import { Select } from './Select'
import type { AppTheme } from '../theme'

function useMaxWidthMedia(theme: AppTheme): boolean {
  const q = `(max-width: ${theme.breakpoints.md})`
  const [matches, setMatches] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia(q)
    const onChange = () => setMatches(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [q])
  return matches
}

/** `inline`: right-aligned on desktop; one compact row on mobile (label ellipsis + `title` for full text). */
const Nav = styled.nav<{ $inline?: boolean }>`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${({ theme, $inline }) =>
    $inline
      ? `calc(${theme.space.xs} + 0.5rem)`
      : `calc(${theme.space.md} + 0.5rem)`};

  ${({ $inline, theme }) =>
    $inline
      ? `
    margin-left: auto;
    max-width: 100%;
    min-width: 0;

    @media (max-width: ${theme.breakpoints.md}) {
      width: 100%;
      margin-left: 0;
      flex-wrap: nowrap;
      gap: calc(${theme.space.xs} + 0.5rem);
    }

    @media (min-width: calc(${theme.breakpoints.md} + ${theme.borders.hairline})) {
      flex-shrink: 0;
    }
  `
      : `
    margin-top: ${theme.space.lg};
    padding-top: ${theme.space.md};
    border-top: ${theme.borders.hairline} solid ${theme.colors.border};
    justify-content: flex-end;

    @media (max-width: ${theme.breakpoints.md}) {
      flex-wrap: nowrap;
      justify-content: flex-start;
      gap: calc(${theme.space.xs} + 0.5rem);
    }
  `}
`

const PageLabel = styled.span`
  font-size: 0.875rem;
  font-weight: 500;
  color: ${({ theme }) => theme.colors.textMuted};
  white-space: nowrap;
  flex-shrink: 0;
`

const BtnGroup = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => `calc(${theme.space.xs} + 0.5rem)`};
  flex-shrink: 0;

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    margin-left: auto;
  }
`

const IconBtn = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  padding: 0;
  border-radius: 50%;
  border: ${({ theme }) => theme.borders.hairline} solid ${({ theme }) => theme.colors.border};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.text};
  cursor: pointer;
  flex-shrink: 0;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    opacity 0.15s ease;

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    width: 1.875rem;
    height: 1.875rem;
  }

  &:hover:not(:disabled) {
    border-color: ${({ theme }) => theme.colors.primary};
    background: ${({ theme }) => theme.colors.bg};
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 ${({ theme }) => theme.focus.ringSpread}
      ${({ theme }) => theme.colors.focusRing};
  }

  &:disabled {
    opacity: 0.38;
    cursor: not-allowed;
  }
`

const FirstBtn = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 2rem;
  padding: 0;
  border: none;
  background: transparent;
  color: ${({ theme }) => theme.colors.text};
  cursor: pointer;
  flex-shrink: 0;
  transition: opacity 0.15s ease;

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    width: 1.625rem;
    height: 1.875rem;
  }

  &:hover:not(:disabled) {
    opacity: 0.75;
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 ${({ theme }) => theme.focus.ringSpread}
      ${({ theme }) => theme.colors.focusRing};
    border-radius: ${({ theme }) => theme.radii.sm};
  }

  &:disabled {
    opacity: 0.28;
    cursor: not-allowed;
  }
`

const Svg = styled.svg`
  width: 1.25rem;
  height: 1.25rem;
  flex-shrink: 0;
`

const PageSizeWrap = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => `calc(${theme.space.xs} + 0.5rem)`};
  min-width: 0;

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    flex: 1 1 0;
    min-width: 0;
  }
`

const PageSizeLabel = styled.label`
  font-size: 0.875rem;
  font-weight: 500;
  color: ${({ theme }) => theme.colors.text};
  white-space: nowrap;
  flex-shrink: 0;

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`

const PageSizeSelect = styled(Select)`
  width: auto;
  min-width: 4.25rem;
  max-width: 100%;
  padding: ${({ theme }) => `${theme.space['2xs']} ${theme.space.sm}`};
  min-height: 2rem;
  line-height: 1.25;
  font-size: 0.8125rem;
  flex-shrink: 0;

  @media (max-width: ${({ theme }) => theme.breakpoints.md}) {
    min-width: 3rem;
    min-height: 1.875rem;
    padding: ${({ theme }) => `${theme.space['2xs']} ${theme.space.xs}`};
  }
`

function IconFirst() {
  return (
    <Svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <line x1="6" y1="7" x2="6" y2="17" strokeLinecap="round" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M14 7l-6 6 6 6" />
    </Svg>
  )
}

function IconPrev() {
  return (
    <Svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 6l-6 6 6 6" />
    </Svg>
  )
}

function IconNext() {
  return (
    <Svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 6l6 6-6 6" />
    </Svg>
  )
}

export type PaginationBarProps = {
  page: number
  total: number
  limit: number
  onPageChange: (page: number) => void
  disabled?: boolean
  /** `inline`: no top border; sits at end of a filter row (e.g. tasks toolbar). */
  variant?: 'default' | 'inline'
  'aria-label'?: string
  /** When set with `pageSizeOptions` and `onPageSizeChange`, shows a rows-per-page control. */
  pageSize?: number
  pageSizeOptions?: readonly number[]
  onPageSizeChange?: (size: number) => void
}

export function PaginationBar({
  page,
  total,
  limit,
  onPageChange,
  disabled = false,
  variant = 'default',
  'aria-label': ariaLabel = 'Pagination',
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
}: PaginationBarProps) {
  // Must run before any conditional return (rules of hooks).
  const pageSizeId = useId()
  const theme = useTheme()
  const isMobilePagination = useMaxWidthMedia(theme)

  if (total <= 0 || limit <= 0) {
    return null
  }

  const totalPages = Math.max(1, Math.ceil(total / limit))
  const atFirst = page <= 1
  const atLast = page >= totalPages
  const inline = variant === 'inline'
  const showPageSize =
    pageSizeOptions &&
    pageSizeOptions.length > 0 &&
    onPageSizeChange &&
    pageSize != null

  return (
    <Nav aria-label={ariaLabel} $inline={inline}>
      {showPageSize ? (
        <PageSizeWrap>
          <PageSizeLabel
            htmlFor={pageSizeId}
            title={isMobilePagination ? 'Rows per page:' : undefined}
          >
            Rows per page:
          </PageSizeLabel>
          <PageSizeSelect
            id={pageSizeId}
            value={String(pageSize)}
            disabled={disabled}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            aria-label="Rows per page"
          >
            {pageSizeOptions.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </PageSizeSelect>
        </PageSizeWrap>
      ) : null}
      <PageLabel aria-live="polite" aria-label={`Page ${page}`}>
        Page: {page}
      </PageLabel>
      <BtnGroup>
        <FirstBtn
          type="button"
          disabled={disabled || atFirst}
          onClick={() => onPageChange(1)}
          aria-label="First page"
          title="First page"
        >
          <IconFirst />
        </FirstBtn>
        <IconBtn
          type="button"
          disabled={disabled || atFirst}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
          title="Previous page"
        >
          <IconPrev />
        </IconBtn>
        <IconBtn
          type="button"
          disabled={disabled || atLast}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
          title="Next page"
        >
          <IconNext />
        </IconBtn>
      </BtnGroup>
    </Nav>
  )
}
