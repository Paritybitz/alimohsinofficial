import { PALETTE, hex, type ThemeName } from '../gl/engine'
import { currentTheme, readPref } from './theme'

/**
 * Brand colour options (Ali, 2026-12-28: red and black "feels very bloody and
 * vampire like"). Same paper; the ink takes a tint of the accent, so nothing is
 * pure black. Preview only, until Ali picks one.
 */
interface Tone {
  paper: string
  ink: string
  accent: string
}
export type PaletteName = 'lapis' | 'green' | 'saffron' | 'red'

export const PALETTES: Record<PaletteName, { label: string; light: Tone; dark: Tone }> = {
  lapis: {
    label: 'Lapis',
    light: { paper: '#f3f0e6', ink: '#12172b', accent: '#2340c8' },
    dark: { paper: '#0e1120', ink: '#eae6da', accent: '#8099ff' },
  },
  green: {
    label: 'Green',
    light: { paper: '#f3f0e6', ink: '#10201a', accent: '#0b6b4a' },
    dark: { paper: '#0c1512', ink: '#e8e5d8', accent: '#4cb88c' },
  },
  saffron: {
    label: 'Saffron',
    light: { paper: '#f3f0e6', ink: '#2a1b14', accent: '#a84e08' },
    dark: { paper: '#17100c', ink: '#efe5d5', accent: '#f0a63a' },
  },
  red: {
    label: 'Red (now)',
    light: { paper: '#f3f0e6', ink: '#0b0b0a', accent: '#c8231e' },
    dark: { paper: '#0f0f0e', ink: '#e8e3d5', accent: '#c8231e' },
  },
}

let current: PaletteName = 'red'
export const tone = (theme: ThemeName = currentTheme()) => PALETTES[current][theme]

const vars = (t: Tone, field: string) =>
  `--paper:${t.paper};--ink:${t.ink};--red:${t.accent};--field:${field};` +
  [['--ink-2', 74], ['--ink-3', 50], ['--hairline', 15], ['--tile', 5]]
    .map(([k, a]) => `${k}:color-mix(in srgb, ${t.ink} ${a}%, transparent);`)
    .join('')

export function setPalette(name: PaletteName) {
  current = name
  const p = PALETTES[name]
  let sheet = document.getElementById('palette') as HTMLStyleElement | null
  if (!sheet) {
    sheet = document.createElement('style')
    sheet.id = 'palette'
    document.head.append(sheet)
  }
  const field = p.light.accent
  sheet.textContent = `:root{${vars(p.light, field)}}:root[data-theme='dark']{${vars(p.dark, field)}}`
  for (const theme of ['light', 'dark'] as const) {
    PALETTE[theme].paper = hex(p[theme].paper)
    PALETTE[theme].ink = hex(p[theme].ink)
  }
  const theme = currentTheme()
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', p[theme].paper)
  window.dispatchEvent(new CustomEvent('themechange', { detail: { theme, pref: readPref() } }))
}
