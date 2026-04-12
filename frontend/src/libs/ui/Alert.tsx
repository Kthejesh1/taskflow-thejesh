import styled, { css } from 'styled-components'

type Tone = 'error' | 'success' | 'info'

const toneStyles = {
  error: css`
    background: ${({ theme }) => theme.colors.errorBg};
    color: ${({ theme }) => theme.colors.danger};
    border-color: ${({ theme }) => theme.colors.errorBorder};
  `,
  success: css`
    background: ${({ theme }) => theme.colors.successBg};
    color: ${({ theme }) => theme.colors.success};
    border-color: ${({ theme }) => theme.colors.successBorder};
  `,
  info: css`
    background: ${({ theme }) => theme.colors.infoBg};
    color: ${({ theme }) => theme.colors.infoText};
    border-color: ${({ theme }) => theme.colors.infoBorder};
  `,
}

export const Alert = styled.div<{ $tone?: Tone }>`
  padding: ${({ theme }) => `${theme.space.sm} ${theme.space.md}`};
  border: ${({ theme }) => theme.borders.hairline} solid transparent;
  border-radius: ${({ theme }) => theme.radii.sm};
  font-size: 0.875rem;
  line-height: 1.45;
  ${(p: { $tone?: Tone }) => {
    const t: Tone = p.$tone ?? 'error'
    return toneStyles[t]
  }}
`
