import { useEffect, useRef } from 'react'
import { registerPlane } from '../gl/store'
import { PixelField } from './Ink'

interface SectionHeadProps {
  label: string
  title: string
  titleId: string
  /** The title stands on a colour field, over the canvas: keep the plain text. */
  onField?: boolean
}

/**
 * The title of a chapter. It comes together from pixels (WebGL).
 */
export function SectionHead({ label, title, titleId, onField }: SectionHeadProps) {
  const ref = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || onField) return
    let release: (() => void) | undefined
    let gone = false
    const draw = () => {
      if (gone) return
      release?.()
      const src = picture(el, title)
      release = src ? registerPlane(el, { kind: 'title', src, duration: 1.3 }) : undefined
      el.classList.toggle('is-drawn', !!src)
    }
    document.fonts.ready.then(draw)
    let width = window.innerWidth
    const onResize = () => {
      if (window.innerWidth === width) return
      width = window.innerWidth
      draw()
    }
    window.addEventListener('resize', onResize)
    return () => {
      gone = true
      window.removeEventListener('resize', onResize)
      release?.()
      el.classList.remove('is-drawn')
    }
  }, [title, onField])

  return (
    <div className="head" data-ink-hover={onField || undefined}>
      {onField && <PixelField seed={4.2} />}
      <div className="head__rail" aria-hidden="true">
        <span className="head__label">{label}</span>
      </div>
      <h2 id={titleId} ref={ref} className="head__title" data-drift={onField ? undefined : 0.1}>
        {title}
      </h2>
    </div>
  )
}

/** The title as a picture, in exactly the place and size the browser set it. */
function picture(el: HTMLElement, text: string) {
  const style = getComputedStyle(el)
  const w = el.offsetWidth
  const h = el.offsetHeight
  const size = parseFloat(style.fontSize)
  // More than one line: leave it to the browser.
  if (!w || h > size * 1.6) return ''
  const k = Math.min(2, window.devicePixelRatio || 1) * 1.25
  const c = document.createElement('canvas')
  c.width = Math.ceil(w * k)
  c.height = Math.ceil(h * k)
  const g = c.getContext('2d')
  if (!g) return ''
  g.scale(c.width / w, c.height / h)
  g.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
  if ('letterSpacing' in g) g.letterSpacing = style.letterSpacing
  const m = g.measureText(text)
  const box = m.fontBoundingBoxAscent + m.fontBoundingBoxDescent
  const pad = parseFloat(style.paddingTop)
  g.fillText(text, 0, pad + (h - pad - parseFloat(style.paddingBottom) - box) / 2 + m.fontBoundingBoxAscent)
  return c.toDataURL()
}
