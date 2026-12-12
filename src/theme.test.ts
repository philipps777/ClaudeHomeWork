import { describe, expect, it, vi } from 'vitest'
import { applyTheme, getInitialTheme, readStoredTheme, saveTheme, THEME_STORAGE_KEY } from './theme'

function osPrefersDark(dark: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({ matches: dark && query === '(prefers-color-scheme: dark)', media: query })),
  )
}

describe('theme', () => {
  it('follows the OS setting when nothing is saved', () => {
    osPrefersDark(false)
    expect(getInitialTheme()).toBe('light')
    osPrefersDark(true)
    expect(getInitialTheme()).toBe('dark')
  })

  it('uses the saved theme over the OS setting', () => {
    osPrefersDark(false)
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    expect(getInitialTheme()).toBe('dark')

    osPrefersDark(true)
    localStorage.setItem(THEME_STORAGE_KEY, 'light')
    expect(getInitialTheme()).toBe('light')
  })

  it('ignores an invalid saved value', () => {
    osPrefersDark(true)
    localStorage.setItem(THEME_STORAGE_KEY, 'purple')
    expect(readStoredTheme()).toBeNull()
    expect(getInitialTheme()).toBe('dark')
  })

  it('does not throw when storage is blocked', () => {
    osPrefersDark(true)
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })

    expect(getInitialTheme()).toBe('dark')
    expect(() => saveTheme('light')).not.toThrow()
  })

  it('saves the theme in localStorage', () => {
    saveTheme('dark')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
  })

  it('sets the dark class and color scheme on <html>', () => {
    applyTheme('dark')
    expect(document.documentElement).toHaveClass('dark')
    expect(document.documentElement.style.colorScheme).toBe('dark')

    applyTheme('light')
    expect(document.documentElement).not.toHaveClass('dark')
    expect(document.documentElement.style.colorScheme).toBe('light')
  })
})
