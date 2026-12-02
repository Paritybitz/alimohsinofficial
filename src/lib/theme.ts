/**
 * Light / dark / system. The choice is kept in localStorage ('theme');
 * "system" is stored as no value. index.html applies it before first paint.
 * Switching spreads the new paper from the toggle in a circle, like ink
 * soaking outwards (View Transitions; instant where unsupported).
 */
export type ThemePref = 'light' | 'dark' | 'system'
export type Theme = 'light' | 'dark'

const KEY = 'theme'
const media = window.matchMedia('(prefers-color-scheme: dark)')
const PAPER: Record<Theme, string> = { light: '#f3f0e6', dark: '#0f0f0e' }

export function readPref(): ThemePref {
  try {
    const value = localStorage.getItem(KEY)
    return value === 'light' || value === 'dark' ? value : 'system'
  } catch {
    return 'system'
  }
}

export const resolveTheme = (pref: ThemePref): Theme =>
  pref === 'system' ? (media.matches ? 'dark' : 'light') : pref

export const currentTheme = (): Theme =>
  document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'

function apply(pref: ThemePref) {
  const root = document.documentElement
  const theme = resolveTheme(pref)
  root.dataset.theme = theme
  root.dataset.themePref = pref
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', PAPER[theme])
  window.dispatchEvent(new CustomEvent('themechange', { detail: { theme, pref } }))
}

type TransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { ready: Promise<void> }
}

export function setThemePref(pref: ThemePref, origin?: { x: number; y: number }) {
  try {
    if (pref === 'system') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, pref)
  } catch {
    /* private mode: the choice lasts for this visit only */
  }

  const doc = document as TransitionDocument
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (resolveTheme(pref) === currentTheme() || !doc.startViewTransition || reduced) {
    apply(pref)
    return
  }

  const x = origin?.x ?? window.innerWidth - 48
  const y = origin?.y ?? 48
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  const transition = doc.startViewTransition(() => apply(pref))
  transition.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 950, easing: 'cubic-bezier(0.7, 0, 0.25, 1)', pseudoElement: '::view-transition-new(root)' },
      )
    })
    .catch(() => {})
}

/** Follow the OS while the choice is "system". */
media.addEventListener('change', () => {
  if (readPref() === 'system') apply('system')
})
