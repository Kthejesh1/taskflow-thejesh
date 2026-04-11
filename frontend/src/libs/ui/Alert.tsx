import styled, { css } from 'styled-components'

type Tone = 'error' | 'success' | 'info'

const toneStyles = {
  error: css`
    background: ${({ theme }) => theme.colors.errorBg};
    color: ${({ theme }) => theme.colors.danger};
    border-color: rgba(220, 38, 38, 0.25);
  `,
  success: css`
    background: #ecfdf5;
    color: ${({ theme }) => theme.colors.success};
    border-color: rgba(5, 150, 105, 0.25);
  `,
  info: css`
    background: ${({ theme }) => theme.colors.warningBg};
    color: #92400e;
    border-color: rgba(245, 158, 11, 0.3);
  `,
}

export const Alert = styled.div<{ $tone?: Tone }>`
  padding: ${({ theme }) => `${theme.space.sm} ${theme.space.md}`};
  border: 1px solid transparent;
  border-radius: ${({ theme }) => theme.radii.sm};
  font-size: 0.875rem;
  line-height: 1.45;
  ${(p: { $tone?: Tone }) => {
    const t: Tone = p.$tone ?? 'error'
    return toneStyles[t]
  }}
`
