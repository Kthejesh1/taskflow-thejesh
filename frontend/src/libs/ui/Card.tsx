import styled from 'styled-components'

export const Card = styled.article`
  background: ${({ theme }) => theme.colors.surface};
  border: ${({ theme }) => theme.borders.hairline} solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.md};
  box-shadow: ${({ theme }) => theme.shadow.sm};
  overflow: hidden;
`

export const CardBody = styled.div`
  padding: ${({ theme }) => theme.space.md};

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    padding: ${({ theme }) => theme.space.lg};
  }
`

export const CardTitle = styled.h3`
  margin: 0 0 ${({ theme }) => theme.space.sm};
  font-size: 1.0625rem;
  font-weight: 600;
`
