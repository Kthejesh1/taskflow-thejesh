import styled from 'styled-components'
import { Card } from '../libs/ui/Card'
import { SkeletonBar } from '../libs/ui/Skeleton'

const Shell = styled(Card)`
  height: ${({ theme }) => theme.layout.projectCardMinHeight};
  display: flex;
  flex-direction: column;
  overflow: hidden;
`

const Inner = styled.div`
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: ${({ theme }) => theme.space.md};

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    padding: ${({ theme }) => theme.space.lg};
  }
`

const TitleLine = styled(SkeletonBar)`
  flex-shrink: 0;
`

const DescBlock = styled.div`
  flex: 1;
  min-height: 0;
  margin-top: ${({ theme }) => theme.space.xs};
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space.xs};
`

const Meta = styled.div`
  flex-shrink: 0;
  margin-top: ${({ theme }) => theme.space.sm};
  padding-top: ${({ theme }) => theme.space.sm};
  border-top: ${({ theme }) => theme.borders.hairline} solid
    ${({ theme }) => theme.colors.border};
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.space['2xs']};
`

type Props = {
  'aria-hidden'?: boolean | 'true' | 'false'
}

export function ProjectCardSkeleton(props: Props) {
  return (
    <Shell aria-hidden={props['aria-hidden'] ?? true}>
      <Inner>
        <TitleLine $height="1.125rem" $width="72%" />
        <DescBlock>
          <SkeletonBar $height="0.75rem" $width="100%" />
          <SkeletonBar $height="0.75rem" $width="88%" />
          <SkeletonBar $height="0.75rem" $width="64%" />
        </DescBlock>
        <Meta>
          <SkeletonBar $height="0.65rem" $width="45%" />
          <SkeletonBar $height="0.65rem" $width="62%" />
        </Meta>
      </Inner>
    </Shell>
  )
}
