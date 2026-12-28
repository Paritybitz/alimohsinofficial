import { useEffect, useState } from 'react'
import { PALETTES, setPalette, type PaletteName } from '../lib/palettes'

const names = Object.keys(PALETTES) as PaletteName[]
const asked = new URLSearchParams(window.location.search).get('palette') as PaletteName | null

/** Preview only (built with VITE_PALETTES=1): compare the brand colours on the real page. */
export function PalettePicker() {
  const [name, setName] = useState<PaletteName>(asked && names.includes(asked) ? asked : 'marigold')
  useEffect(() => setPalette(name), [name])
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
