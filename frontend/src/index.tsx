import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ThemeModeProvider } from './context/ThemeModeContext'
import { GlobalStyle } from './libs/globalStyle'
import './index.css'
import App from './App'
import reportWebVitals from './reportWebVitals'

// Theme (light/dark) wraps the router so pages and styled-components see one `ThemeProvider`.
const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement)

root.render(
  <React.StrictMode>
    <ThemeModeProvider>
      <GlobalStyle />
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ThemeModeProvider>
  </React.StrictMode>,
)

reportWebVitals()
