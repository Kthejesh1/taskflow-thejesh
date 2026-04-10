import { useState } from 'react'
import { Link as RouterLink, useNavigate } from 'react-router-dom'
import {
  Alert,
  Box,
  Button,
  Link,
  Paper,
  TextField,
  Typography,
} from '@mui/material'
import styled from 'styled-components'
import { api, ApiError } from '../lib/api'
import { validateRegister } from '../lib/validation'
import { useAuth } from '../context/AuthContext'

const AuthPaper = styled(Paper)`
  max-width: 420px;
  margin: ${({ theme }) => theme.spacing(4, 'auto', 0)};
  padding: ${({ theme }) => theme.spacing(3)};
`

export function RegisterPage() {
  const { setSession } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitError(null)
    const v = validateRegister({ name, email, password })
    if (v) {
      setFieldErrors(v)
      return
    }
    setFieldErrors({})
    setLoading(true)
    try {
      const res = await api.register({
        name: name.trim(),
        email: email.trim(),
        password,
      })
      setSession({ token: res.token, user: res.user })
      navigate('/projects', { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fields) setFieldErrors(err.fields)
        setSubmitError(err.message)
      } else {
        setSubmitError('Something went wrong')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box sx={{ px: 2 }}>
      <Typography variant="h4" component="h1" gutterBottom align="center">
        TaskFlow
      </Typography>
      <Typography
        variant="body2"
        color="text.secondary"
        align="center"
        sx={{ mb: 2 }}
      >
        Create an account
      </Typography>
      <AuthPaper elevation={2}>
        <form onSubmit={handleSubmit} noValidate>
          {submitError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {submitError}
            </Alert>
          )}
          <TextField
            fullWidth
            label="Name"
            autoComplete="name"
            margin="normal"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={Boolean(fieldErrors.name)}
            helperText={fieldErrors.name}
          />
          <TextField
            fullWidth
            label="Email"
            type="email"
            autoComplete="email"
            margin="normal"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={Boolean(fieldErrors.email)}
            helperText={fieldErrors.email}
          />
          <TextField
            fullWidth
            label="Password"
            type="password"
            autoComplete="new-password"
            margin="normal"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={Boolean(fieldErrors.password)}
            helperText={fieldErrors.password}
          />
          <Button
            type="submit"
            fullWidth
            variant="contained"
            sx={{ mt: 2 }}
            disabled={loading}
          >
            {loading ? 'Creating account…' : 'Register'}
          </Button>
        </form>
        <Typography variant="body2" sx={{ mt: 2 }} align="center">
          Already have an account?{' '}
          <Link component={RouterLink} to="/login">
            Sign in
          </Link>
        </Typography>
      </AuthPaper>
    </Box>
  )
}
