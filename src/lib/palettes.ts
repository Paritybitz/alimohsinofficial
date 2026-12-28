import { PALETTE, hex, type ThemeName } from '../gl/engine'
import { currentTheme, readPref } from './theme'

/**
 * Brand colours (Ali, 2026-12-28: "navy blue, another color, and accent
 * color"; red and black "feels very bloody and vampire like"). Navy is fixed.
 * Preview only, until Ali picks the other two.
 */
interface Tone {
  paper: string
  ink: string
  /** The large shape: علی on the first screen. */
  second: string
  /** Small and rare: links, one word, one mark. */
  accent: string
  /** Where the two names cross. */
  cross: string
}
export type PaletteName = 'sky' | 'marigold' | 'sage'

export const PALETTES: Record<PaletteName, { label: string; light: Tone; dark: Tone }> = {
  marigold: {
    label: 'Marigold',
    light: { paper: '#f3f0e6', ink: '#13244b', second: '#f2b340', accent: '#2a5fd0', cross: '#2a5fd0' },
    dark: { paper: '#0f1b38', ink: '#f0ebdd', second: '#f2b340', accent: '#8fb2ff', cross: '#0f1b38' },
  },
  sky: {
    label: 'Sky',
    light: { paper: '#f3f0e6', ink: '#13244b', second: '#9dbde8', accent: '#bf4408', cross: '#bf4408' },
    dark: { paper: '#0f1b38', ink: '#f0ebdd', second: '#9dbde8', accent: '#ff9a5c', cross: '#0f1b38' },
  },
  sage: {
    label: 'Sage',
    light: { paper: '#f3f0e6', ink: '#13244b', second: '#a9c4a6', accent: '#855600', cross: '#855600' },
    dark: { paper: '#0f1b38', ink: '#f0ebdd', second: '#a9c4a6', accent: '#f2c063', cross: '#0f1b38' },
  },
}

let current: PaletteName = 'marigold'
export const tone = (theme: ThemeName = currentTheme()) => PALETTES[current][theme]

const vars = (t: Tone, field: string) =>
  `--paper:${t.paper};--ink:${t.ink};--red:${t.accent};--second:${t.second};--field:${field};` +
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
  const field = p.light.ink
  sheet.textContent = `:root{${vars(p.light, field)}}:root[data-theme='dark']{${vars(p.dark, field)}}`
  for (const theme of ['light', 'dark'] as const) {
    PALETTE[theme].paper = hex(p[theme].paper)
    PALETTE[theme].ink = hex(p[theme].ink)
    PALETTE[theme].second = hex(p[theme].second)
    PALETTE[theme].accent = hex(p[theme].accent)
  }
  const theme = currentTheme()
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', p[theme].paper)
  window.dispatchEvent(new CustomEvent('themechange', { detail: { theme, pref: readPref() } }))
}
