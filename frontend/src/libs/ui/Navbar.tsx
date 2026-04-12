import styled from 'styled-components'
import { Link, useMatch } from 'react-router-dom'
import { ThemeToggleButton } from './ThemeToggleButton'

const Bar = styled.header`
  position: sticky;
  top: 0;
  z-index: ${({ theme }) => theme.zIndex.navbar};
  background: ${({ theme }) => theme.colors.surface};
  border-bottom: ${({ theme }) => theme.borders.hairline} solid
    ${({ theme }) => theme.colors.border};
  box-shadow: ${({ theme }) => theme.shadow.sm};
`

const Inner = styled.div`
  width: 100%;
  max-width: none;
  margin: 0;
  box-sizing: border-box;
  padding: ${({ theme }) => `${theme.space.sm} ${theme.space.md}`};
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${({ theme }) => theme.space.md};

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    padding: ${({ theme }) => `${theme.space.md} ${theme.space.xl}`};
  }
`

const BrandBlock = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  align-self: center;
  gap: ${({ theme }) => theme.space['2xs']};
  margin-right: auto;
  min-width: 0;
`

const Brand = styled(Link)`
  font-weight: 700;
  font-size: 1.125rem;
  color: ${({ theme }) => theme.colors.text};
  text-decoration: none;

  &:hover {
    color: ${({ theme }) => theme.colors.text};
    text-decoration: none;
  }
`

/** Mirrors LogoutBtn: secondary line under the primary label. */
const BackToProjectsLink = styled(Link)`
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.2;
  color: ${({ theme }) => theme.colors.primary};
  text-decoration: none;
  align-self: flex-start;

  &:hover {
    text-decoration: underline;
  }
`

const UserBlock = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  align-self: center;
  gap: ${({ theme }) => theme.space['2xs']};
  min-width: 0;
  max-width: ${({ theme }) => theme.layout.userBlockNarrow};

  @media (min-width: ${({ theme }) => theme.breakpoints.sm}) {
    max-width: ${({ theme }) => theme.layout.userBlockWide};
  }
`

const UserMeta = styled.span`
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.textMuted};
  width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`

const LogoutBtn = styled.button`
  background: none;
  border: none;
  padding: 0;
  margin: 0;
  align-self: flex-start;
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.2;
  color: ${({ theme }) => theme.colors.primary};
  cursor: pointer;
  text-align: left;

  &:hover {
    text-decoration: underline;
  }
`

type NavbarProps = {
  userName: string
  onLogout: () => void
}

export function Navbar({ userName, onLogout }: NavbarProps) {
  const projectDetail = useMatch('/projects/:projectId')
  return (
    <Bar>
      <Inner>
        <BrandBlock>
          <Brand to="/projects">TaskFlow</Brand>
          {projectDetail ? (
            <BackToProjectsLink to="/projects">← Projects</BackToProjectsLink>
          ) : null}
        </BrandBlock>
        <UserBlock>
          <UserMeta title={userName}>{userName}</UserMeta>
          <LogoutBtn type="button" onClick={onLogout}>
            Log out
          </LogoutBtn>
        </UserBlock>
        <ThemeToggleButton />
      </Inner>
    </Bar>
  )
}
