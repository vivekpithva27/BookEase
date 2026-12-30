export const THEME_STORAGE_KEY = 'bookease-theme'
export const DEFAULT_THEME = 'light' as const

export type ThemeMode = 'light' | 'dark'

export interface ColorPalette {
  primary: string
  primaryHover: string
  secondary: string
  background: string
  surface: string
  mainText: string
  secondaryText: string
  border: string
  success: string
  warning: string
  danger: string
}

/**
 * Centralized BookEase theme configuration.
 * Matches the CSS custom properties declared in src/index.css.
 */
export const themeConfig = {
  brandName: 'BookEase',
  defaultTheme: DEFAULT_THEME,
  storageKey: THEME_STORAGE_KEY,
  fontFamily:
    '"Inter", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  palettes: {
    light: {
      primary: '#4F46E5',
      primaryHover: '#4338CA',
      secondary: '#7C3AED',
      background: '#F8FAFC',
      surface: '#FFFFFF',
      mainText: '#0F172A',
      secondaryText: '#64748B',
      border: '#E2E8F0',
      success: '#16A34A',
      warning: '#F59E0B',
      danger: '#DC2626',
    },
    dark: {
      primary: '#6366F1',
      primaryHover: '#4F46E5',
      secondary: '#8B5CF6',
      background: '#0B1120',
      surface: '#111827',
      mainText: '#F8FAFC',
      secondaryText: '#94A3B8',
      border: '#1E293B',
      success: '#22C55E',
      warning: '#F59E0B',
      danger: '#EF4444',
    },
  } satisfies Record<ThemeMode, ColorPalette>,
  typography: {
    display: 'text-3xl font-bold tracking-tight sm:text-4xl',
    h1: 'text-2xl font-bold tracking-tight sm:text-3xl',
    h2: 'text-xl font-semibold tracking-tight',
    h3: 'text-base font-semibold tracking-tight',
    body: 'text-sm leading-relaxed text-text-secondary',
    bodyStrong: 'text-sm font-medium text-foreground',
    label: 'text-sm font-medium text-foreground',
    caption: 'text-xs text-text-secondary',
    overline: 'text-xs font-semibold uppercase tracking-wider text-text-secondary',
  },
  radius: {
    sm: 'rounded-md',
    md: 'rounded-lg',
    lg: 'rounded-xl',
    full: 'rounded-full',
  },
} as const
