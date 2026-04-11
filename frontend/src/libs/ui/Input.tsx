import styled from 'styled-components'

export const Label = styled.label`
  display: block;
  font-size: 0.875rem;
  font-weight: 500;
  color: ${({ theme }) => theme.colors.text};
  margin-bottom: ${({ theme }) => theme.space.xs};
`

export const Input = styled.input`
  display: block;
  width: 100%;
  padding: ${({ theme }) => `${theme.space.sm} ${theme.space.md}`};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.sm};
  background: ${({ theme }) => theme.colors.surface};
  color: ${({ theme }) => theme.colors.text};
  transition: border-color 0.15s, box-shadow 0.15s;

  &:focus {
    outline: none;
    border-color: ${({ theme }) => theme.colors.primary};
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
  }

  &::placeholder {
    color: ${({ theme }) => theme.colors.textMuted};
  }
`

export const FieldError = styled.span`
  display: block;
  margin-top: ${({ theme }) => theme.space.xs};
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.danger};
`

export const FieldGroup = styled.div`
  margin-bottom: ${({ theme }) => theme.space.md};
`
