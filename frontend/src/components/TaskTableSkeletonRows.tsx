import styled from 'styled-components'
import { SkeletonBar } from '../libs/ui/Skeleton'

const Td = styled.td`
  padding: ${({ theme }) => theme.space.sm} ${({ theme }) => theme.space.md};
  border-bottom: ${({ theme }) => theme.borders.hairline} solid
    ${({ theme }) => theme.colors.border};
  vertical-align: middle;
`

const TitleTd = styled(Td)`
  min-width: 0;
`

const TitleStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
`

type Props = {
  rows?: number
}

export function TaskTableSkeletonRows({ rows = 5 }: Props) {
  return (
    <>
      {Array.from({ length: rows }, (_, i) => (
        <tr key={i} aria-hidden>
          <TitleTd>
            <TitleStack>
              <SkeletonBar $height="0.9rem" $width="min(17.5rem, 75%)" />
              <SkeletonBar $height="0.7rem" $width="min(12.5rem, 55%)" />
            </TitleStack>
          </TitleTd>
          <Td className="hide-sm">
            <SkeletonBar $height="0.75rem" $width="3.25rem" />
          </Td>
          <Td>
            <SkeletonBar $height="2rem" $width="7.375rem" />
          </Td>
          <Td className="hide-sm">
            <SkeletonBar $height="0.75rem" $width="min(7.5rem, 100%)" />
          </Td>
          <Td className="hide-sm">
            <SkeletonBar $height="0.75rem" $width="4.5rem" />
          </Td>
          <Td>
            <SkeletonBar $height="2rem" $width="min(8rem, 100%)" />
          </Td>
        </tr>
      ))}
    </>
  )
}
