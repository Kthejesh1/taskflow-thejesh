/**
 * Full-viewport-height panel sliding in from the right (backdrop + body scroll lock).
 * Used for long forms instead of a centered, scrolling modal.
 */
import { type ReactNode, useEffect, useState } from 'react'
import styled from 'styled-components'
import { Button } from './Button'

const Backdrop = styled.div<{ $visible: boolean }>`
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  z-index: ${({ theme }) => theme.zIndex.modal};
  opacity: ${({ $visible }) => ($visible ? 1 : 0)};
  transition: opacity 0.2s ease;
  pointer-events: ${({ $visible }) => ($visible ? 'auto' : 'none')};
`

const Panel = styled.aside<{ $visible: boolean }>`
  position: fixed;
  top: 0;
  right: 0;
  height: 100vh;
  height: 100dvh;
  width: min(${({ theme }) => theme.layout.sidePanel}, 100vw);
  max-width: 100vw;
  background: ${({ theme }) => theme.colors.surface};
  box-shadow: ${({ theme }) => theme.shadow.md};
  z-index: ${({ theme }) => theme.zIndex.modal + 1};
  display: flex;
  flex-direction: column;
  transform: translateX(${({ $visible }) => ($visible ? '0' : '100%')});
  transition: transform 0.25s ease;
`

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.space.md};
  flex-shrink: 0;
  padding: ${({ theme }) => theme.space.md} ${({ theme }) => theme.space.lg};
  border-bottom: ${({ theme }) => theme.borders.hairline} solid
    ${({ theme }) => theme.colors.border};
`

const Title = styled.h2`
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
`

const Body = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: ${({ theme }) => theme.space.lg};
`

const Footer = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.space.sm};
  flex-shrink: 0;
  padding: ${({ theme }) => theme.space.md} ${({ theme }) => theme.space.lg};
  border-top: ${({ theme }) => theme.borders.hairline} solid
    ${({ theme }) => theme.colors.border};
  background: ${({ theme }) => theme.colors.surface};
`

type SidePanelProps = {
  title: string
  open: boolean
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}

export function SidePanel({ title, open, onClose, children, footer }: SidePanelProps) {
  const [mounted, setMounted] = useState(false)
  const [visible, setVisible] = useState(false)

  // Double rAF: first paint with translateX(100%), then transition to 0. On close, delay unmount for exit animation.
  useEffect(() => {
    if (open) {
      setMounted(true)
      const id = requestAnimationFrame(() => {
        requestAnimationFrame(() => setVisible(true))
      })
      return () => cancelAnimationFrame(id)
    }
    setVisible(false)
    const t = window.setTimeout(() => setMounted(false), 250)
    return () => clearTimeout(t)
  }, [open])

  useEffect(() => {
    if (!mounted) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [mounted])

  useEffect(() => {
    if (!mounted) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mounted, onClose])

  if (!mounted) return null

  return (
    <>
      <Backdrop
        role="presentation"
        $visible={visible}
        onClick={(e) => e.target === e.currentTarget && onClose()}
      />
      <Panel
        role="dialog"
        aria-modal="true"
        aria-labelledby="side-panel-title"
        $visible={visible}
        onClick={(e) => e.stopPropagation()}
      >
        <Header>
          <Title id="side-panel-title">{title}</Title>
          <Button type="button" $variant="ghost" onClick={onClose} aria-label="Close">
            ✕
          </Button>
        </Header>
        <Body>{children}</Body>
        {footer != null ? <Footer>{footer}</Footer> : null}
      </Panel>
    </>
  )
}
