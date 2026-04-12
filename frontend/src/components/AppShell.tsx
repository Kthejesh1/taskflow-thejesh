import { Outlet } from 'react-router-dom'
import { Navbar } from '../libs/ui/Navbar'
import { Container } from '../libs/layout/Container'
import { useAuth } from '../context/AuthContext'

/** Authenticated layout: top nav + main container around nested routes. */
export function AppShell() {
  const { user, logout } = useAuth()
  if (!user) return <Outlet />
  return (
    <>
      <Navbar userName={user.name} onLogout={logout} />
      <Container>
        <Outlet />
      </Container>
    </>
  )
}
