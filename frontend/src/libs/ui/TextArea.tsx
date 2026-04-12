import styled from 'styled-components'

export const TextArea = styled.textarea`
  display: block;
  width: 100%;
  min-height: 5.5rem;
  padding: ${({ theme }) => `${theme.space.sm} ${theme.space.md}`};
  border: ${({ theme }) => theme.borders.hairline} solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.sm};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.text};
  resize: vertical;
  transition: border-color 0.15s, box-shadow 0.15s;

  &:focus {
    outline: none;
    border-color: ${({ theme }) => theme.colors.primary};
    box-shadow: 0 0 0 ${({ theme }) => theme.focus.ringSpread}
      ${({ theme }) => theme.colors.focusRing};
  }

  &::placeholder {
    color: ${({ theme }) => theme.colors.textMuted};
  }
`
