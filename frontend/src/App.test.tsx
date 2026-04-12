import type { ReactNode } from 'react'
import { render, screen } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import { GlobalStyle } from './libs/globalStyle'
import { ThemeModeProvider } from './context/ThemeModeContext'
import App from './App'

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <ThemeModeProvider>
      <GlobalStyle />
      <BrowserRouter>{children}</BrowserRouter>
    </ThemeModeProvider>
  )
}

test('unauthenticated user sees login', async () => {
  render(<App />, { wrapper: Wrapper })
  expect(await screen.findByRole('heading', { name: /taskflow/i })).toBeInTheDocument()
  expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
})
