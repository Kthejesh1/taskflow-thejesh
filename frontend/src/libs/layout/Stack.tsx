import styled from 'styled-components'
import type { AppTheme } from '../theme'

export const Stack = styled.div<{
  $gap?: keyof AppTheme['space']
  $align?: 'stretch' | 'center' | 'flex-start' | 'flex-end'
  $justify?: 'flex-start' | 'center' | 'flex-end' | 'space-between'
  $wrap?: boolean
}>`
  display: flex;
  flex-direction: column;
  align-items: ${({ $align = 'stretch' }) => $align};
  justify-content: ${({ $justify }) => $justify ?? 'flex-start'};
  flex-wrap: ${({ $wrap }) => ($wrap ? 'wrap' : 'nowrap')};
  gap: ${({ theme, $gap = 'md' }) => theme.space[$gap]};
`

export const Row = styled.div<{
  $gap?: keyof AppTheme['space']
  $align?: 'stretch' | 'center' | 'flex-start' | 'flex-end'
  $justify?: 'flex-start' | 'center' | 'flex-end' | 'space-between'
  $wrap?: boolean
}>`
  display: flex;
  flex-direction: row;
  align-items: ${({ $align = 'center' }) => $align};
  justify-content: ${({ $justify }) => $justify ?? 'flex-start'};
  flex-wrap: ${({ $wrap }) => ($wrap ? 'wrap' : 'nowrap')};
  gap: ${({ theme, $gap = 'md' }) => theme.space[$gap]};
`
