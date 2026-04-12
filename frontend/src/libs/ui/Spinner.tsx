import styled, { keyframes } from 'styled-components'

const spin = keyframes`
  to {
    transform: rotate(360deg);
  }
`

const Ring = styled.div`
  width: 2.5rem;
  height: 2.5rem;
  border: ${({ theme }) => theme.focus.ringSpread} solid ${({ theme }) => theme.colors.border};
  border-top-color: ${({ theme }) => theme.colors.primary};
  border-radius: 50%;
  animation: ${spin} 0.7s linear infinite;
`

const Wrap = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.space.md};
  padding: ${({ theme }) => theme.space.xxl};
`

const Message = styled.p`
  margin: 0;
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.textMuted};
  text-align: center;
  max-width: ${({ theme }) => theme.layout.spinnerTextMax};
`

type SpinnerProps = {
  /** Short hint shown under the ring (e.g. “Loading projects…”). */
  message?: string
}

export function Spinner({ message }: SpinnerProps) {
  return (
    <Wrap role="status" aria-live="polite" aria-label={message ?? 'Loading'}>
      <Ring />
      {message ? <Message>{message}</Message> : null}
    </Wrap>
  )
}
