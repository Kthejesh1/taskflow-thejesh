import styled from 'styled-components'
import { FieldError } from '../libs/ui/Input'
import { TextArea } from '../libs/ui/TextArea'

export const CharCount = styled.p`
  margin: ${({ theme }) => `${theme.space.xs} 0 0`};
  font-size: 0.75rem;
  line-height: 1.4;
  color: ${({ theme }) => theme.colors.textMuted};
  text-align: right;
`

/** Taller area for long descriptions; text still must stay a single logical line (no line breaks). */
export const DescriptionField = styled(TextArea)`
  min-height: 9.5rem;
  line-height: 1.5;
  resize: vertical;
`

/** Reserves space so the modal height does not jump when name validation toggles. */
export const NameFieldBlock = styled.div`
  position: relative;
  margin-bottom: ${({ theme }) => theme.space.md};
  padding-bottom: 0.5rem;
`

export const NameErrorSlot = styled.div`
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1rem;
  height: 1.5rem;
  display: flex;
  align-items: flex-start;
  overflow-y: auto;
`

export const NameFieldError = styled(FieldError)`
  margin-top: 0;
`

export const DescFieldBlock = styled.div`
  position: relative;
  padding-bottom: 0.5rem;
`

export const DescErrorSlot = styled.div`
  position: absolute;
  left: 0;
  right: 0;
  bottom: -1rem;
  height: 1.5rem;
  display: flex;
  align-items: flex-start;
  overflow-y: auto;
`

export const DescFieldError = styled(FieldError)`
  margin-top: 0;
`
