import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import styled from 'styled-components'
import { Button } from '../libs/ui/Button'
import { FieldGroup, FieldError, Input, Label } from '../libs/ui/Input'
import { Alert } from '../libs/ui/Alert'
import { Stack } from '../libs/layout/Stack'
import { PageTitle, Subtitle } from '../libs/layout/PageTitle'
import { validateRegister } from '../lib/validation'
import { useAuth } from '../context/AuthContext'
import { register, MockApiError } from '../mock/mockApi'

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

export function RegisterPage() {
  const { setSession } = useAuth()
  const navigate = useNavigate()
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
      const res = await register(name.trim(), email.trim(), password)
      setSession({ token: res.token, user: res.user })
      navigate('/projects', { replace: true })
    } catch (err) {
      if (err instanceof MockApiError) {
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
    <AuthWrap>
      <Stack $gap="sm" style={{ textAlign: 'center', marginBottom: 24 }}>
        <PageTitle style={{ marginBottom: 0 }}>TaskFlow</PageTitle>
        <Subtitle style={{ marginBottom: 0 }}>Create an account</Subtitle>
      </Stack>
      <AuthCard>
        <form onSubmit={handleSubmit} noValidate>
          {error && (
            <Alert $tone="error" style={{ marginBottom: 16 }}>
              {error}
            </Alert>
          )}
          <FieldGroup>
            <Label htmlFor="reg-name">Name</Label>
            <Input
              id="reg-name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            {fieldErrors.name && <FieldError>{fieldErrors.name}</FieldError>}
          </FieldGroup>
          <FieldGroup>
            <Label htmlFor="reg-email">Email</Label>
            <Input
              id="reg-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {fieldErrors.email && <FieldError>{fieldErrors.email}</FieldError>}
          </FieldGroup>
          <FieldGroup>
            <Label htmlFor="reg-password">Password</Label>
            <Input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {fieldErrors.password && (
              <FieldError>{fieldErrors.password}</FieldError>
            )}
          </FieldGroup>
          <Button type="submit" $fullWidth disabled={loading}>
            {loading ? 'Creating account…' : 'Register'}
          </Button>
        </form>
        <FooterLink>
          Already have an account? <Link to="/login">Sign in</Link>
        </FooterLink>
      </AuthCard>
    </AuthWrap>
  )
}
