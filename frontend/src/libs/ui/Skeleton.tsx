import styled, { keyframes } from 'styled-components'

const pulse = keyframes`
  0%,
  100% {
    opacity: 0.4;
  }
  50% {
    opacity: 0.75;
  }
`

export const SkeletonBar = styled.span<{
  $width?: string
  $height?: string
  $mt?: string
}>`
  display: block;
  width: ${({ $width }) => $width ?? '100%'};
  max-width: 100%;
  height: ${({ $height }) => $height ?? '0.75rem'};
  margin-top: ${({ $mt }) => $mt ?? '0'};
  border-radius: ${({ theme }) => theme.radii.sm};
  background: ${({ theme }) => theme.colors.border};
  animation: ${pulse} 1.35s ease-in-out infinite;
`
