import styled from 'styled-components'
import { Link } from 'react-router-dom'

const Bar = styled.header`
  position: sticky;
  top: 0;
  z-index: ${({ theme }) => theme.zIndex.navbar};
  background: ${({ theme }) => theme.colors.surface};
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  box-shadow: ${({ theme }) => theme.shadow.sm};
`

const Inner = styled.div`
  max-width: 1120px;
  margin: 0 auto;
  padding: ${({ theme }) => `${theme.space.sm} ${theme.space.md}`};
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: ${({ theme }) => theme.space.md};

  @media (min-width: ${({ theme }) => theme.breakpoints.md}) {
    padding: ${({ theme }) => `${theme.space.md} ${theme.space.lg}`};
  }
`

const Brand = styled(Link)`
  font-weight: 700;
  font-size: 1.125rem;
  color: ${({ theme }) => theme.colors.text};
  text-decoration: none;
  margin-right: auto;

  &:hover {
    color: ${({ theme }) => theme.colors.primary};
  }
`

const UserMeta = styled.span`
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.textMuted};
  max-width: 160px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  @media (min-width: ${({ theme }) => theme.breakpoints.sm}) {
    max-width: 240px;
  }
`

const LogoutBtn = styled.button`
  background: none;
  border: none;
  padding: ${({ theme }) => theme.space.sm};
  font-size: 0.875rem;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.primary};
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
`

type NavbarProps = {
  userName: string
  onLogout: () => void
}

export function Navbar({ userName, onLogout }: NavbarProps) {
  return (
    <Bar>
      <Inner>
        <Brand to="/projects">TaskFlow</Brand>
        <UserMeta title={userName}>{userName}</UserMeta>
        <LogoutBtn type="button" onClick={onLogout}>
          Log out
        </LogoutBtn>
      </Inner>
    </Bar>
  )
}
