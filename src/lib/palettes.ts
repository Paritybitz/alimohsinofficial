import type { ThemeName } from '../gl/engine'
import { currentTheme } from './theme'

/** Brand colours for the pixel name (Ali, 2026-12-28). The page uses the same values: globals.css. */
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

const TONES: Record<ThemeName, Tone> = {
  light: { paper: '#f3f0e6', ink: '#13244b', second: '#f2b340', accent: '#2a5fd0', cross: '#2a5fd0' },
  dark: { paper: '#0f1b38', ink: '#f0ebdd', second: '#f2b340', accent: '#8fb2ff', cross: '#0f1b38' },
}

export const tone = (theme: ThemeName = currentTheme()) => TONES[theme]
