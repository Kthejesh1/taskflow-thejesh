import styled from 'styled-components'
import {
  AppBar,
  Box,
  Button,
  Toolbar,
  Typography,
  useMediaQuery,
} from '@mui/material'
import { Link as RouterLink, Outlet } from 'react-router-dom'
import { useTheme } from '@mui/material/styles'
import { useAuth } from '../context/AuthContext'

const BrandLink = styled(RouterLink)`
  color: inherit;
  text-decoration: none;
  font-weight: 600;
  letter-spacing: 0.02em;
`

const Main = styled.main`
  min-height: calc(100vh - 64px);
  padding: ${({ theme }) => theme.spacing(2)};
  max-width: 1120px;
  margin: 0 auto;
  width: 100%;
  box-sizing: border-box;

  ${({ theme }) => theme.breakpoints.up('md')} {
    padding: ${({ theme }) => theme.spacing(3)};
  }
`

export function AppLayout() {
  const { user, logout } = useAuth()
  const theme = useTheme()
  const isNarrow = useMediaQuery(theme.breakpoints.down('sm'))

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <AppBar position="sticky" color="primary" elevation={0}>
        <Toolbar sx={{ gap: 2, flexWrap: 'wrap' }}>
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            <BrandLink to="/projects">TaskFlow</BrandLink>
          </Typography>
          {user && (
            <>
              <Typography
                variant="body2"
                sx={{ opacity: 0.95, maxWidth: isNarrow ? 140 : 'none' }}
                noWrap
                title={user.email}
              >
                {user.name}
              </Typography>
              <Button color="inherit" onClick={logout} size="small">
                Log out
              </Button>
            </>
          )}
        </Toolbar>
      </AppBar>
      <Main>
        <Outlet />
      </Main>
    </Box>
  )
}
