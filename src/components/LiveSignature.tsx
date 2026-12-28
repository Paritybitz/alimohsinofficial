import { useEffect, useRef, useState } from 'react'
import { identity } from '../data/portfolio'
import { createSignature, type SignatureKind } from '../gl/signature'
import { currentTheme } from '../lib/theme'
import { Wordmark } from './Ink'

const query = new URLSearchParams(window.location.search)
const STILL = query.has('still') || window.matchMedia('(prefers-reduced-motion: reduce)').matches
if (query.has('still')) document.documentElement.classList.add('still')

/** The name as a live object (gl/signature.ts). Without WebGL: the drawn wordmark. */
export function LiveSignature() {
  const ref = useRef<HTMLCanvasElement>(null)
  const [plain, setPlain] = useState(false)

  useEffect(() => {
    if (!ref.current) return
    const kind = (query.get('sign') ?? identity.signature) as SignatureKind
    const live = createSignature(ref.current, kind, STILL)
    if (!live) {
      setPlain(true)
      return
    }
    live.setTheme(currentTheme() === 'dark')
    const onTheme = () => live.setTheme(currentTheme() === 'dark')
    window.addEventListener('themechange', onTheme)
    return () => {
      window.removeEventListener('themechange', onTheme)
      live.destroy()
    }
  }, [])

  return plain ? <Wordmark className="hero__plain" /> : <canvas ref={ref} className="hero__sign" aria-hidden="true" />
}
