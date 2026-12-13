export const THEME_STORAGE_KEY = 'portfolio:theme:v1'
export const DEFAULT_THEME = 'black'
export const THEMES = [
  { id: 'black', name: 'Pure black', description: 'Copper contours on black.', color: '#000000' },
  { id: 'warm', name: 'Warm', description: 'The original. Paper and terracotta.', color: '#f5e8dc' },
  { id: 'midnight', name: 'Midnight', description: 'Warm embers after dark.', color: '#191613' },
  { id: 'forest', name: 'Forest', description: 'Soft sage and deep evergreens.', color: '#e7eee1' },
] as const
export type ThemeId = typeof THEMES[number]['id']

export function isTheme(value: unknown): value is ThemeId {
  return THEMES.some((theme) => theme.id === value)
}

export function readTheme(): ThemeId {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY)
    return isTheme(saved) ? saved : DEFAULT_THEME
  } catch {
    return DEFAULT_THEME
  }
}

export function applyTheme(theme: ThemeId) {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEMES.find((item) => item.id === theme)!.color)
}

export function saveTheme(theme: ThemeId): boolean {
  applyTheme(theme)
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    return true
  } catch {
    return false
  }
}
