import type { ReactNode } from 'react'
import { render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { ThemeProvider as MuiThemeProvider } from '@mui/material/styles'
import { ThemeProvider as ScThemeProvider } from 'styled-components'
import { appTheme } from './theme'
import { AuthProvider } from './context/AuthContext'
import App from './App'

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <BrowserRouter>
      <MuiThemeProvider theme={appTheme}>
        <ScThemeProvider theme={appTheme}>
          <AuthProvider>{children}</AuthProvider>
        </ScThemeProvider>
      </MuiThemeProvider>
    </BrowserRouter>
  )
}

test('redirects to login when unauthenticated', async () => {
  render(<App />, { wrapper: Wrapper })
  expect(await screen.findByRole('heading', { name: /taskflow/i })).toBeInTheDocument()
  expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
})
