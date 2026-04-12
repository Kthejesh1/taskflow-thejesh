import styled from 'styled-components'

/** Full-viewport auth layout; use with `AuthFloatingControls` for theme toggle. */
export const AuthPageWrap = styled.div`
  position: relative;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: ${({ theme }) => `${theme.space.xl} ${theme.space.md}`};
`

export const AuthFloatingControls = styled.div`
  position: absolute;
  top: ${({ theme }) => theme.space.md};
  right: ${({ theme }) => theme.space.md};
  z-index: 1;
`

/** Fixed vertical space for success/error alerts so the form does not jump. */
export const AuthTopBannerSlot = styled.div`
  min-height: 2rem;
  max-height: 4rem;
  margin-bottom: ${({ theme }) => theme.space.sm};
  overflow-y: auto;
`

/** Wrap label + input; reserves a line under the input for validation text. */
export const AuthFieldBlock = styled.div`
  position: relative;
  margin-bottom: ${({ theme }) => theme.space.sm};
  padding-bottom: 1.0625rem;
`

/** Sits in the reserved padding under the input (does not affect layout flow). */
export const AuthFieldError = styled.span`
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  font-size: 0.8125rem;
  line-height: 1.3;
  color: ${({ theme }) => theme.colors.danger};
`
