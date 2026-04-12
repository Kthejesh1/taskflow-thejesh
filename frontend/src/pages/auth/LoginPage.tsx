import { useEffect, useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import styled from 'styled-components'
import { Button } from '../../libs/ui/Button'
import { Input, Label } from '../../libs/ui/Input'
import { Alert } from '../../libs/ui/Alert'
import {
  AuthFieldBlock,
  AuthFieldError,
  AuthFloatingControls,
  AuthPageWrap,
  AuthTopBannerSlot,
} from './authFormLayout'
import { ThemeToggleButton } from '../../libs/ui/ThemeToggleButton'
import { Stack } from '../../libs/layout/Stack'
import { PageTitle, Subtitle } from '../../libs/layout/PageTitle'
import { validateLogin } from '../../lib/validation'
import { useAuth } from '../../context/AuthContext'
import { ApiError, loginApi } from '../../api/apiService'

const AuthCard = styled.div`
  width: 100%;
  max-width: ${({ theme }) => theme.layout.authCardMax};
  background: ${({ theme }) => theme.colors.surface};
  border: ${({ theme }) => theme.borders.hairline} solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: ${({ theme }) => theme.space.lg};
  box-shadow: ${({ theme }) => theme.shadow.md};
`

type LoginLocationState = {
  from?: string
  registered?: boolean
  email?: string
}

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
  const navState = (location.state ?? null) as LoginLocationState | null
  const from = navState?.from ?? '/projects'

  const [email, setEmail] = useState(navState?.email ?? '')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(
    navState?.registered
      ? 'Account created. Sign in with your email and password.'
      : null,
  )
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (navState?.registered) {
      navigate(location.pathname, {
        replace: true,
        state: from !== '/projects' ? { from } : undefined,
      })
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- one-time strip of register flash state

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccessMsg(null)
    const v = validateLogin({ email, password })
    if (v) {
      setFieldErrors(v)
      return
    }
    setFieldErrors({})
    setLoading(true)
    try {
      const res = await loginApi(email.trim(), password)
      setSession({ token: res.token, user: res.user })
      navigate(from, { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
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
    <AuthPageWrap>
      <AuthFloatingControls>
        <ThemeToggleButton />
      </AuthFloatingControls>
      <Stack $gap="sm" style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
        <PageTitle style={{ marginBottom: 0 }}>TaskFlow</PageTitle>
        <Subtitle style={{ marginBottom: 0 }}>Sign in to continue</Subtitle>
      </Stack>
      <AuthCard>
        <form onSubmit={handleSubmit} noValidate>
          <AuthTopBannerSlot>
            {successMsg ? (
              <Alert $tone="success" style={{ margin: 0 }}>
                {successMsg}
              </Alert>
            ) : error ? (
              <Alert $tone="error" style={{ margin: 0 }}>
                {error}
              </Alert>
            ) : null}
          </AuthTopBannerSlot>
          <AuthFieldBlock>
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              placeholder="you@example.com"
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'login-email-err' : undefined}
            />
            {fieldErrors.email ? (
              <AuthFieldError id="login-email-err" role="alert">
                {fieldErrors.email}
              </AuthFieldError>
            ) : null}
          </AuthFieldBlock>
          <AuthFieldBlock>
            <Label htmlFor="login-password">Password</Label>
            <Input
              id="login-password"
              type="password"
              autoComplete="current-password"
              value={password}
              placeholder="Enter your password"
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? 'login-password-err' : undefined}
            />
            {fieldErrors.password ? (
              <AuthFieldError id="login-password-err" role="alert">
                {fieldErrors.password}
              </AuthFieldError>
            ) : null}
          </AuthFieldBlock>
          <Button type="submit" $fullWidth disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
        <FooterLink>
          No account? <Link to="/register">Register</Link>
        </FooterLink>
      </AuthCard>
    </AuthPageWrap>
  )
}
