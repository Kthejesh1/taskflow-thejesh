import { Link } from 'react-router-dom'
import styled from 'styled-components'
import { Card, CardBody, CardTitle } from '../../libs/ui/Card'

export const Grid = styled.div`
  display: grid;
  gap: ${({ theme }) => theme.space.md};
  grid-template-columns: 1fr;

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    grid-template-columns: repeat(2, 1fr);
  }

  @media (min-width: ${({ theme }) => theme.breakpoints.lg}) {
    grid-template-columns: repeat(3, 1fr);
  }
`

export const ProjectCard = styled(Card)`
  height: ${({ theme }) => theme.layout.projectCardMinHeight};
  display: flex;
  flex-direction: column;
  overflow: visible;
  position: relative;
  transition: box-shadow 0.15s ease;

  &:hover {
    box-shadow: ${({ theme }) => theme.shadow.md};
  }
`

export const ProjectCardLink = styled(Link)`
  text-decoration: none;
  color: inherit;
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
`

export const CardInner = styled(CardBody)`
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: ${({ theme }) => theme.space.md};

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    padding: ${({ theme }) => theme.space.lg};
  }
`

export const TitleRow = styled.div<{ $padForMenu?: boolean }>`
  padding-right: ${({ $padForMenu, theme }) => ($padForMenu ? '2.75rem' : '0')};
`

export const ProjectTitle = styled(CardTitle)`
  flex-shrink: 0;
  margin-bottom: ${({ theme }) => theme.space.xs};
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  word-break: break-word;
`

export const Desc = styled.p`
  flex: 1;
  min-height: 0;
  margin: ${({ theme }) => `${theme.space.xs} 0 0`};
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.textMuted};
  line-height: 1.45;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 4;
  overflow: hidden;
  word-break: break-word;
`

export const DescSpacer = styled.div`
  flex: 1;
  min-height: 0;
`

export const MetaRow = styled.div`
  flex-shrink: 0;
  margin-top: ${({ theme }) => theme.space.sm};
  padding-top: ${({ theme }) => theme.space.sm};
  border-top: ${({ theme }) => theme.borders.hairline} solid
    ${({ theme }) => theme.colors.border};
  font-size: 0.75rem;
  line-height: 1.45;
  color: ${({ theme }) => theme.colors.textMuted};
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space['2xs']};
`

export const MetaLabel = styled.span`
  font-weight: 600;
  color: ${({ theme }) => theme.colors.textMuted};
`

export const EmptyCard = styled(Card)`
  grid-column: 1 / -1;
`

export const EmptyDesc = styled.p`
  margin: 0;
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.textMuted};
  line-height: 1.45;
`

export const PaginationToolbar = styled.div`
  display: flex;
  justify-content: flex-end;
  align-items: center;
  width: 100%;
  min-width: 0;
  margin-bottom: ${({ theme }) => theme.space.md};
  padding: ${({ theme }) => `${theme.space.xs} ${theme.space.md}`};
  background: ${({ theme }) => theme.colors.surface};
  border: ${({ theme }) => theme.borders.hairline} solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.md};
  box-shadow: ${({ theme }) => theme.shadow.sm};
`
