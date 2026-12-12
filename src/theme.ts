export type Theme = 'light' | 'dark'

/** localStorage key. The inline script in index.html reads the same key before the first paint. */
export const THEME_STORAGE_KEY = 'theme'

const DARK_QUERY = '(prefers-color-scheme: dark)'

/** The saved theme, or null when nothing valid is saved or storage is not available. */
export function readStoredTheme(): Theme | null {
  try {
    const value = window.localStorage.getItem(THEME_STORAGE_KEY)
    return value === 'light' || value === 'dark' ? value : null
  } catch {
    return null
  }
}

function prefersDark(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(DARK_QUERY).matches
}

/** Saved choice first; otherwise the OS setting. */
export function getInitialTheme(): Theme {
  return readStoredTheme() ?? (prefersDark() ? 'dark' : 'light')
}

export function applyTheme(theme: Theme): void {
  const root = document.documentElement
  root.classList.toggle('dark', theme === 'dark')
  root.style.colorScheme = theme
}

/** Saves the choice. Blocked storage is ignored: the theme still works for this visit. */
export function saveTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Storage is full or blocked (e.g. private mode).
  }
}
