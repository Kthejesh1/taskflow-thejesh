import { useEffect, useRef, useState } from 'react'
import styled from 'styled-components'

const Wrapper = styled.div`
  position: absolute;
  top: ${({ theme }) => theme.space.md};
  right: ${({ theme }) => theme.space.md};
  z-index: 20;
`

/** Pill-style control (⋯) inspired by compact “more” affordances; sits above the card link. */
const KebabButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.125rem;
  min-width: 2.25rem;
  height: 1.75rem;
  padding: 0 ${({ theme }) => theme.space.sm};
  border: none;
  border-radius: 999px;
  background: ${({ theme }) => theme.colors.primary};
  color: #fff;
  cursor: pointer;
  box-shadow: ${({ theme }) => theme.shadow.sm};

  &:hover {
    background: ${({ theme }) => theme.colors.primaryHover};
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 ${({ theme }) => theme.focus.ringSpread}
      ${({ theme }) => theme.colors.focusRing};
  }
`

const Dot = styled.span`
  width: 0.2rem;
  height: 0.2rem;
  border-radius: 50%;
  background: currentColor;
`

const MenuPanel = styled.div`
  position: absolute;
  top: calc(100% + ${({ theme }) => theme.space.xs});
  right: 0;
  min-width: 8rem;
  padding: ${({ theme }) => theme.space.xs} 0;
  background: ${({ theme }) => theme.colors.surface};
  border: ${({ theme }) => theme.borders.hairline} solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.sm};
  box-shadow: ${({ theme }) => theme.shadow.md};
  z-index: 21;
`

const MenuItem = styled.button`
  display: block;
  width: 100%;
  text-align: left;
  padding: ${({ theme }) => `${theme.space.sm} ${theme.space.md}`};
  border: none;
  background: transparent;
  font-size: 0.875rem;
  font-weight: 500;
  color: ${({ theme }) => theme.colors.text};
  cursor: pointer;

  &:hover {
    background: ${({ theme }) => theme.colors.bg};
  }

  &[data-danger='true'] {
    color: ${({ theme }) => theme.colors.danger};
  }

  &:focus-visible {
    outline: none;
    box-shadow: inset 0 0 0 ${({ theme }) => theme.focus.ringSpread}
      ${({ theme }) => theme.colors.focusRing};
  }
`

type Props = {
  onEdit: () => void
  onDelete: () => void
}

export function ProjectCardMenu({ onEdit, onDelete }: Props) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  return (
    <Wrapper
      ref={wrapRef}
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
      }}
    >
      <KebabButton
        type="button"
        aria-label="Project actions"
        aria-expanded={open}
        aria-haspopup="menu"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          setOpen((o) => !o)
        }}
      >
        <Dot aria-hidden />
        <Dot aria-hidden />
        <Dot aria-hidden />
      </KebabButton>
      {open ? (
        <MenuPanel role="menu" aria-label="Project actions">
          <MenuItem
            type="button"
            role="menuitem"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation()
              setOpen(false)
              onEdit()
            }}
          >
            Edit
          </MenuItem>
          <MenuItem
            type="button"
            role="menuitem"
            data-danger
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation()
              setOpen(false)
              onDelete()
            }}
          >
            Delete
          </MenuItem>
        </MenuPanel>
      ) : null}
    </Wrapper>
  )
}
