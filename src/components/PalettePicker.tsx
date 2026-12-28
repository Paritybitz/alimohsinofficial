import { useEffect, useState } from 'react'
import { PALETTES, setPalette, type PaletteName } from '../lib/palettes'

const names = Object.keys(PALETTES) as PaletteName[]
const query = new URLSearchParams(window.location.search)
const asked = query.get('palette') as PaletteName | null

/** Preview only (built with VITE_PALETTES=1): compare the brand colours on the real page. */
export function PalettePicker() {
  const [name, setName] = useState<PaletteName>(asked && names.includes(asked) ? asked : 'marigold')
  useEffect(() => setPalette(name), [name])
  // Kept off the page (Ali, 2026-12-28: "too much going on"); add ?palettes to compare.
  if (!query.has('palettes')) return null
  return (
    <div className="palettes" role="group" aria-label="Brand colour">
      {names.map((n) => (
        <button key={n} type="button" aria-pressed={n === name} onClick={() => setName(n)}>
          <i style={{ background: `linear-gradient(90deg, ${PALETTES[n].light.ink} 34%, ${PALETTES[n].light.second} 34% 67%, ${PALETTES[n].light.accent} 67%)` }} />
          {PALETTES[n].label}
        </button>
      ))}
    </div>
  )
}
