import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ThemeProvider as MuiThemeProvider } from '@mui/material/styles'
import { ThemeProvider as ScThemeProvider } from 'styled-components'
import CssBaseline from '@mui/material/CssBaseline'
import { appTheme } from './theme'
import { AuthProvider } from './context/AuthContext'
import './index.css'
import App from './App'
import reportWebVitals from './reportWebVitals'

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement)

root.render(
  <React.StrictMode>
    <BrowserRouter>
      <MuiThemeProvider theme={appTheme}>
        <ScThemeProvider theme={appTheme}>
          <CssBaseline />
          <AuthProvider>
            <App />
          </AuthProvider>
        </ScThemeProvider>
      </MuiThemeProvider>
    </BrowserRouter>
  </React.StrictMode>,
)

reportWebVitals()
