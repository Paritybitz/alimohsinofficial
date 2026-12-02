import { useEffect, useState } from 'react'
import { readPref, setThemePref, type ThemePref } from '../lib/theme'

const ORDER: ThemePref[] = ['light', 'dark', 'system']
const LABEL: Record<ThemePref, string> = { light: 'Light', dark: 'Dark', system: 'Auto' }

/** Light → Dark → Auto. The new paper spreads out from the button. */
export function ThemeToggle() {
  const [pref, setPref] = useState<ThemePref>(readPref)

  useEffect(() => {
    const sync = () => setPref(readPref())
    window.addEventListener('themechange', sync)
    return () => window.removeEventListener('themechange', sync)
  }, [])

  const next = ORDER[(ORDER.indexOf(pref) + 1) % ORDER.length]

  return (
    <button
      type="button"
      className="theme"
      data-pref={pref}
      aria-label={`Theme: ${LABEL[pref]}. Switch to ${LABEL[next]}.`}
      title={`Theme: ${LABEL[pref]}`}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        setThemePref(next, { x: r.left + r.width / 2, y: r.top + r.height / 2 })
        setPref(next)
      }}
    >
      <svg className="theme__glyph" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <circle className="theme__ring" cx="12" cy="12" r="7.5" />
        <path className="theme__fill" d="M12 4.5a7.5 7.5 0 0 1 0 15z" />
        <circle className="theme__full" cx="12" cy="12" r="7.5" />
      </svg>
      <span className="theme__label">{LABEL[pref]}</span>
    </button>
  )
}
