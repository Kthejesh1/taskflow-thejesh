/**
 * Layout tokens use `rem` so spacing scales with the root font size (browser / user zoom).
 * Px comments assume 1rem = 16px (see `globalStyle`: html { font-size: 100% }).
 */
const shared = {
  space: {
    '2xs': '0.125rem' /* 2px */,
    xs: '0.25rem' /* 4px */,
    sm: '0.5rem' /* 8px */,
    md: '1rem' /* 16px */,
    lg: '1.5rem' /* 24px */,
    xl: '2rem' /* 32px */,
    xxl: '3rem' /* 48px */,
  },
  radii: {
    sm: '0.375rem' /* 6px */,
    md: '0.625rem' /* 10px */,
    lg: '0.875rem' /* 14px */,
  },
  font: {
    sans: '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif',
  },
  breakpoints: {
    sm: '23.4375rem' /* 375px */,
    md: '48rem' /* 768px */,
    lg: '80rem' /* 1280px */,
    /** One step below `md` for max-width media (was 767px). */
    belowMd: '47.9375rem' /* 767px */,
    /** One step above `md` for min-width JS / media (was 769px). */
    aboveMd: '48.0625rem' /* 769px */,
  },
  layout: {
    contentMax: '70rem' /* 1120px */,
    authCardMax: '26.25rem' /* 420px */,
    modalNarrow: '30rem' /* 480px */,
    modalWide: '40rem' /* 640px */,
    modalMaxTallLg: '51.25rem' /* 820px */,
    modalMaxTallSm: '40rem' /* 640px */,
    sidePanel: '27.5rem' /* 440px */,
    projectCardMinHeight: '13.75rem' /* 220px */,
    spinnerTextMax: '17.5rem' /* 280px */,
    userBlockNarrow: '10rem' /* 160px */,
    userBlockWide: '15rem' /* 240px */,
    mobileFiltersMax: '30rem' /* 480px */,
  },
  borders: {
    hairline: '0.0625rem' /* 1px */,
  },
  focus: {
    ringSpread: '0.1875rem' /* 3px */,
  },
  zIndex: {
    modal: 1000,
    navbar: 100,
  },
} as const

/** Pre-built media strings (same values as `breakpoints.*` in `rem`). */
export const mediaQuery = {
  minWidthDesktop: `(min-width: ${shared.breakpoints.aboveMd})`,
  maxWidthBelowMd: `(max-width: ${shared.breakpoints.belowMd})`,
} as const

export interface AppTheme {
  space: typeof shared.space
  radii: typeof shared.radii
  font: typeof shared.font
  breakpoints: typeof shared.breakpoints
  layout: typeof shared.layout
  borders: typeof shared.borders
  focus: typeof shared.focus
  zIndex: typeof shared.zIndex
  colors: {
    bg: string
    surface: string
    text: string
    textMuted: string
    primary: string
    primaryHover: string
    danger: string
    border: string
    success: string
    warningBg: string
    errorBg: string
    successBg: string
    infoBg: string
    infoText: string
    focusRing: string
    successBorder: string
    errorBorder: string
    infoBorder: string
  }
  shadow: {
    sm: string
    md: string
  }
}

export const lightTheme: AppTheme = {
  ...shared,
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
    successBg: '#ecfdf5',
    infoBg: '#fffbeb',
    infoText: '#92400e',
    focusRing: 'rgba(37, 99, 235, 0.2)',
    successBorder: 'rgba(5, 150, 105, 0.25)',
    errorBorder: 'rgba(220, 38, 38, 0.25)',
    infoBorder: 'rgba(245, 158, 11, 0.3)',
  },
  shadow: {
    sm: '0 0.0625rem 0.125rem rgba(0,0,0,0.06)' /* 0 1px 2px */,
    md: '0 0.25rem 0.75rem rgba(0,0,0,0.08)' /* 0 4px 12px */,
  },
}

export const darkTheme: AppTheme = {
  ...shared,
  colors: {
    bg: '#0c0f14',
    surface: '#151922',
    text: '#e8eaed',
    textMuted: '#8b95a5',
    primary: '#60a5fa',
    primaryHover: '#93c5fd',
    danger: '#f87171',
    border: '#2a3140',
    success: '#34d399',
    warningBg: '#2d2618',
    errorBg: '#2a1818',
    successBg: '#0f2922',
    infoBg: '#2d2618',
    infoText: '#fcd34d',
    focusRing: 'rgba(96, 165, 250, 0.25)',
    successBorder: 'rgba(52, 211, 153, 0.35)',
    errorBorder: 'rgba(248, 113, 113, 0.35)',
    infoBorder: 'rgba(252, 211, 77, 0.35)',
  },
  shadow: {
    sm: '0 0.0625rem 0.125rem rgba(0,0,0,0.45)',
    md: '0 0.25rem 1.5rem rgba(0,0,0,0.5)' /* 0 4px 24px */,
  },
}

/** @deprecated Use `lightTheme` — kept for gradual migration */
export const theme = lightTheme
