import { useEffect, useRef, useState } from 'react'
import { identity } from '../data/portfolio'
import { createPoster } from '../gl/poster'
import { createScene } from '../gl/scene'
import { createSignature, type SignatureKind } from '../gl/signature'
import { tone } from '../lib/palettes'
import { Wordmark } from './Ink'

const query = new URLSearchParams(window.location.search)
const STILL = query.has('still') || window.matchMedia('(prefers-reduced-motion: reduce)').matches
if (query.has('still')) document.documentElement.classList.add('still')

/** The name as a live object (gl/signature.ts). Without WebGL: the drawn wordmark. */
export function LiveSignature({ onPlace }: { onPlace: (drawn: boolean) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [plain, setPlain] = useState(false)

  useEffect(() => {
    if (!ref.current) return
    const kind = (query.get('sign') ?? identity.signature) as SignatureKind | 'poster' | 'scene'
    const live =
      kind === 'scene'
        ? createScene(ref.current, STILL, '/images/brand/cliff.png')
        : kind === 'poster'
          ? createPoster(ref.current, STILL)
          : createSignature(ref.current, kind, STILL)
    if (!live) {
      setPlain(true)
      return
    }
    onPlace(kind === 'scene')
    const onTheme = () => live.setColors(tone())
    onTheme()
    window.addEventListener('themechange', onTheme)
    return () => {
      window.removeEventListener('themechange', onTheme)
      live.destroy()
    }
  }, [onPlace])

  return plain ? <Wordmark className="hero__plain" /> : <canvas ref={ref} className="hero__sign" aria-hidden="true" />
}
