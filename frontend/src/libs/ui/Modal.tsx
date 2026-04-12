/** Centered overlay dialog with scrollable body (e.g. create project). */
import { useEffect } from 'react'
import styled from 'styled-components'
import { Button } from './Button'

const Backdrop = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  z-index: ${({ theme }) => theme.zIndex.modal};
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding: ${({ theme }) => theme.space.md};

  @media (min-width: ${({ theme }) => theme.breakpoints.sm}) {
    align-items: center;
    padding: ${({ theme }) => theme.space.lg};
  }
`

type PanelSize = 'default' | 'lg'

const Panel = styled.div<{ $size?: PanelSize }>`
  background: ${({ theme }) => theme.colors.surface};
  border-radius: ${({ theme }) => theme.radii.lg};
  width: 100%;
  max-width: ${({ theme, $size }) =>
    $size === 'lg' ? theme.layout.modalWide : theme.layout.modalNarrow};
  max-height: ${({ theme, $size }) =>
    $size === 'lg'
      ? `min(92vh, ${theme.layout.modalMaxTallLg})`
      : `min(90vh, ${theme.layout.modalMaxTallSm})`};
  overflow: auto;
  box-shadow: ${({ theme }) => theme.shadow.md};
`

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.space.md};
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
  padding: ${({ theme }) => theme.space.lg};
`

const Footer = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: ${({ theme }) => theme.space.sm};
  padding: ${({ theme }) => theme.space.md} ${({ theme }) => theme.space.lg};
  border-top: ${({ theme }) => theme.borders.hairline} solid
    ${({ theme }) => theme.colors.border};
`

export type ModalSize = PanelSize

type ModalProps = {
  title: string
  open: boolean
  onClose: () => void
  children: React.ReactNode
  footer?: React.ReactNode
  /** `lg` widens and raises the panel (e.g. create-project form). */
  size?: ModalSize
}

export function Modal({ title, open, onClose, children, footer, size }: ModalProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <Backdrop
      role="presentation"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <Panel
        $size={size}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <Header>
          <Title id="modal-title">{title}</Title>
          <Button type="button" $variant="ghost" onClick={onClose} aria-label="Close">
            ✕
          </Button>
        </Header>
        <Body>{children}</Body>
        {footer != null ? <Footer>{footer}</Footer> : null}
      </Panel>
    </Backdrop>
  )
}
