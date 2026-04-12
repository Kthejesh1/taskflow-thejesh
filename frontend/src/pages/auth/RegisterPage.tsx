import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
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
import { validateRegister } from '../../lib/validation'
import { useAuth } from '../../context/AuthContext'
import { ApiError, registerApi } from '../../api/apiService'

const AuthCard = styled.div`
  width: 100%;
  max-width: ${({ theme }) => theme.layout.authCardMax};
  background: ${({ theme }) => theme.colors.surface};
  border: ${({ theme }) => theme.borders.hairline} solid ${({ theme }) => theme.colors.border};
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

export function RegisterPage() {
  const navigate = useNavigate()
  const { setSession } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const v = validateRegister({ name, email, password })
    if (v) {
      setFieldErrors(v)
      return
    }
    setFieldErrors({})
    setLoading(true)
    try {
      const { token, user } = await registerApi(name.trim(), email.trim(), password)
      setSession({ token, user })
      navigate('/projects', { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fields) setFieldErrors(err.fields)
        setError(
          err.message === 'validation failed'
            ? 'Please fix the fields below'
            : err.message,
        )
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
        <Subtitle style={{ marginBottom: 0 }}>Create an account</Subtitle>
      </Stack>
      <AuthCard>
        <form onSubmit={handleSubmit} noValidate>
          <AuthTopBannerSlot>
            {error ? (
              <Alert $tone="error" style={{ margin: 0 }}>
                {error}
              </Alert>
            ) : null}
          </AuthTopBannerSlot>
          <AuthFieldBlock>
            <Label htmlFor="reg-name">Name</Label>
            <Input
              id="reg-name"
              autoComplete="name"
              value={name}
              placeholder="Your full name"
              onChange={(e) => setName(e.target.value)}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? 'reg-name-err' : undefined}
            />
            {fieldErrors.name ? (
              <AuthFieldError id="reg-name-err" role="alert">
                {fieldErrors.name}
              </AuthFieldError>
            ) : null}
          </AuthFieldBlock>
          <AuthFieldBlock>
            <Label htmlFor="reg-email">Email</Label>
            <Input
              id="reg-email"
              type="email"
              autoComplete="email"
              value={email}
              placeholder="you@example.com"
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? 'reg-email-err' : undefined}
            />
            {fieldErrors.email ? (
              <AuthFieldError id="reg-email-err" role="alert">
                {fieldErrors.email}
              </AuthFieldError>
            ) : null}
          </AuthFieldBlock>
          <AuthFieldBlock>
            <Label htmlFor="reg-password">Password</Label>
            <Input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              value={password}
              placeholder="Enter new password (Min 6 chars...)"
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? 'reg-password-err' : undefined}
            />
            {fieldErrors.password ? (
              <AuthFieldError id="reg-password-err" role="alert">
                {fieldErrors.password}
              </AuthFieldError>
            ) : null}
          </AuthFieldBlock>
          <Button type="submit" $fullWidth disabled={loading}>
            {loading ? 'Creating account…' : 'Register'}
          </Button>
        </form>
        <FooterLink>
          Already have an account? <Link to="/login">Sign in</Link>
        </FooterLink>
      </AuthCard>
    </AuthPageWrap>
  )
}
