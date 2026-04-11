export const theme = {
  colors: {
    bg: '#f4f6f9',
    surface: '#ffffff',
    text: '#1a1d24',
    textMuted: '#5c6578',
    primary: '#2563eb',
    primaryHover: '#1d4ed8',
    danger: '#dc2626',
    border: '#e2e8f0',
    success: '#059669',
    warningBg: '#fffbeb',
    errorBg: '#fef2f2',
  },
  space: {
    xs: '4px',
    sm: '8px',
    md: '16px',
    lg: '24px',
    xl: '32px',
    xxl: '48px',
  },
  radii: {
    sm: '6px',
    md: '10px',
    lg: '14px',
  },
  font: {
    sans: '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif',
  },
  breakpoints: {
    sm: '375px',
    md: '768px',
    lg: '1280px',
  },
  shadow: {
    sm: '0 1px 2px rgba(0,0,0,0.06)',
    md: '0 4px 12px rgba(0,0,0,0.08)',
  },
  zIndex: {
    modal: 1000,
    navbar: 100,
  },
} as const

export type AppTheme = typeof theme
