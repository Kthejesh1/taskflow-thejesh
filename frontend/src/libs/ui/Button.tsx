import styled, { css } from 'styled-components'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

const variantStyles = {
  primary: css`
    background: ${({ theme }) => theme.colors.primary};
    color: #fff;
    border-color: transparent;
    &:hover:not(:disabled) {
      background: ${({ theme }) => theme.colors.primaryHover};
    }
  `,
  secondary: css`
    background: ${({ theme }) => theme.colors.surface};
    color: ${({ theme }) => theme.colors.text};
    border-color: ${({ theme }) => theme.colors.border};
    &:hover:not(:disabled) {
      background: ${({ theme }) => theme.colors.bg};
    }
  `,
  ghost: css`
    background: transparent;
    color: ${({ theme }) => theme.colors.primary};
    border-color: transparent;
    &:hover:not(:disabled) {
      background: ${({ theme }) => theme.colors.bg};
    }
  `,
  danger: css`
    background: ${({ theme }) => theme.colors.danger};
    color: #fff;
    border-color: transparent;
    &:hover:not(:disabled) {
      filter: brightness(0.95);
    }
  `,
}

export const Button = styled.button<{ $variant?: Variant; $fullWidth?: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.space.sm};
  padding: ${({ theme }) => `${theme.space.sm} ${theme.space.md}`};
  min-height: 2.5rem;
  font-size: 0.9375rem;
  font-weight: 600;
  line-height: 1.2;
  border: ${({ theme }) => theme.borders.hairline} solid transparent;
  border-radius: ${({ theme }) => theme.radii.sm};
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease, opacity 0.15s;

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }

  ${(p: { $variant?: Variant }) => {
    const v: Variant = p.$variant ?? 'primary'
    return variantStyles[v]
  }}
  ${({ $fullWidth }) =>
    $fullWidth &&
    css`
      width: 100%;
    `}
`
