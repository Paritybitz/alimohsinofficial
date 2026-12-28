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

const TONE: Tone = { paper: '#ffffff', ink: '#13244b', second: '#f2b340', accent: '#2a5fd0', cross: '#2a5fd0' }

export const tone = () => TONE
