import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import styled from 'styled-components'
import { Button } from '../libs/ui/Button'
import { FieldGroup, FieldError, Input, Label } from '../libs/ui/Input'
import { Alert } from '../libs/ui/Alert'
import { Stack } from '../libs/layout/Stack'
import { PageTitle, Subtitle } from '../libs/layout/PageTitle'
import { validateLogin } from '../lib/validation'
import { useAuth } from '../context/AuthContext'
import { login, MockApiError } from '../mock/mockApi'

const AuthWrap = styled.div`
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: ${({ theme }) => `${theme.space.xl} ${theme.space.md}`};
`

const AuthCard = styled.div`
  width: 100%;
  max-width: 420px;
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: ${({ theme }) => theme.space.lg};
  box-shadow: ${({ theme }) => theme.shadow.md};
`

const FooterLink = styled.div`
  margin-top: ${({ theme }) => theme.space.md};
  text-align: center;
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.textMuted};

  a {
    color: ${({ theme }) => theme.colors.primary};
    font-weight: 600;
    text-decoration: none;
    &:hover {
      text-decoration: underline;
    }
  }
`

export function LoginPage() {
  const { setSession } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from =
    (location.state as { from?: string } | null)?.from ?? '/projects'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const v = validateLogin({ email, password })
    if (v) {
      setFieldErrors(v)
      return
    }
    setFieldErrors({})
    setLoading(true)
    try {
      const res = await login(email.trim(), password)
      setSession({ token: res.token, user: res.user })
      navigate(from, { replace: true })
    } catch (err) {
      if (err instanceof MockApiError) {
        if (err.fields) setFieldErrors(err.fields)
        setError(err.message === 'unauthorized' ? 'Invalid email or password' : err.message)
      } else {
        setError('Something went wrong')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthWrap>
      <Stack $gap="sm" style={{ textAlign: 'center', marginBottom: 24 }}>
        <PageTitle style={{ marginBottom: 0 }}>TaskFlow</PageTitle>
        <Subtitle style={{ marginBottom: 0 }}>Sign in to continue</Subtitle>
      </Stack>
      <AuthCard>
        <form onSubmit={handleSubmit} noValidate>
          {error && (
            <Alert $tone="error" style={{ marginBottom: 16 }}>
              {error}
            </Alert>
          )}
          <FieldGroup>
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
            />
            {fieldErrors.email && <FieldError>{fieldErrors.email}</FieldError>}
          </FieldGroup>
          <FieldGroup>
            <Label htmlFor="login-password">Password</Label>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
            />
            {fieldErrors.password && (
              <FieldError>{fieldErrors.password}</FieldError>
            )}
          </FieldGroup>
          <Button type="submit" $fullWidth disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
        <FooterLink>
          No account? <Link to="/register">Register</Link>
        </FooterLink>
      </AuthCard>
    </AuthWrap>
  )
}
