import type { ReactNode } from 'react'
import { render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { ThemeProvider } from 'styled-components'
import { theme } from './libs/theme'
import { GlobalStyle } from './libs/globalStyle'
import App from './App'

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider theme={theme}>
      <GlobalStyle />
      <BrowserRouter>{children}</BrowserRouter>
    </ThemeProvider>
  )
}

test('unauthenticated user sees login', async () => {
  render(<App />, { wrapper: Wrapper })
  expect(await screen.findByRole('heading', { name: /taskflow/i })).toBeInTheDocument()
  expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
})
