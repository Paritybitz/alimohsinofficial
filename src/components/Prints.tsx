import { useEffect, useRef, useState } from 'react'
import type { Media } from '../data/portfolio'
import { Dialog } from './Dialog'
import { InkImage } from './Ink'

/**
 * Photos as paper prints floating on the water. Each one is whole (a 9:16
 * print with a paper border, nothing cropped), set down at a slant and
 * slightly overlapping, swaying as if the water moves under it. The print
 * under the pointer lifts, straightens and comes to the front while the
 * others drift aside. Click (or a second tap) opens it full size.
 *
 * The motion runs in its own rAF and writes the transform on each card,
 * plus data-rot / data-scale / data-z on the image so the WebGL plane
 * turns, grows and stacks with it.
 */

interface Layout {
  x: number // % of the stage
  y: number
  rot: number // degrees
}

const DESKTOP: Layout[] = [
  { x: 15, y: 50, rot: -6 },
  { x: 38, y: 55, rot: 3.5 },
  { x: 62, y: 47, rot: -2.5 },
  { x: 85, y: 53, rot: 5.5 },
]

const PHONE: Layout[] = [
  { x: 29, y: 26, rot: -5 },
  { x: 71, y: 29, rot: 4 },
  { x: 30, y: 72, rot: 3 },
  { x: 70, y: 74, rot: -4.5 },
]

export function Prints({ photos }: { photos: Media[] }) {
  const stage = useRef<HTMLDivElement>(null)
  const cards = useRef<(HTMLButtonElement | null)[]>([])
  const [open, setOpen] = useState<number | null>(null)
  const active = useRef<number>(-1)

  useEffect(() => {
    const el = stage.current
    if (!el) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const phone = () => window.innerWidth < 640
    const n = photos.length
    const lift = new Array(n).fill(0)
    const push = new Array(n).fill(0)
    let raf = 0
    let last = performance.now()
    let t = 0

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      t += reduced ? 0 : dt
      const layout = phone() ? PHONE : DESKTOP
      const k = 1 - Math.exp(-dt * 7)
      const hot = active.current
      for (let i = 0; i < n; i++) {
        const card = cards.current[i]
        if (!card) continue
        const L = layout[i % layout.length]
        lift[i] += ((i === hot ? 1 : 0) - lift[i]) * k
        // Neighbours of the lifted print drift away from it.
        const away = hot >= 0 && i !== hot && !phone() ? Math.sign(i - hot) * (1 / Math.abs(i - hot)) : 0
        push[i] += (away - push[i]) * k
        const sway = Math.sin(t * 0.55 + i * 1.9) * 0.9
        const bob = Math.sin(t * 0.8 + i * 1.3) * 5
        const rot = (L.rot + sway) * (1 - lift[i])
        const scale = 1 + 0.12 * lift[i]
        const dx = push[i] * 34
        const dy = bob - 22 * lift[i]
        card.style.left = `${L.x}%`
        card.style.top = `${L.y}%`
        card.style.transform = `translate(-50%, -50%) translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(3)})`
        card.style.zIndex = String(i === hot ? 20 : 10 - Math.abs(i - (n - 1) / 2))
        card.style.setProperty('--lift', lift[i].toFixed(3))
        const img = card.querySelector('img')
        if (img) {
          img.dataset.rot = ((rot * Math.PI) / 180).toFixed(4)
          img.dataset.scale = scale.toFixed(3)
          img.dataset.z = String(i === hot ? 50 : 30 + i)
        }
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [photos.length])

  const coarse = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

  return (
    <>
      <div
        ref={stage}
        className="prints"
        onPointerLeave={() => {
          if (!coarse) active.current = -1
        }}
      >
        {photos.map((photo, i) => (
          <button
            key={photo.src}
            ref={(node) => {
              cards.current[i] = node
            }}
            type="button"
            className="print"
            data-ink-hover
            aria-label={`Open photo: ${photo.alt}`}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') active.current = i
            }}
            onFocus={() => (active.current = i)}
            onBlur={() => {
              if (active.current === i) active.current = -1
            }}
            onClick={() => {
              // On touch: first tap lifts, second tap opens.
              if (coarse && active.current !== i) {
                active.current = i
                return
              }
              setOpen(i)
            }}
          >
            <InkImage
              {...photo}
              className="print__img"
              options={{ tone: 'color', mat: 0.055, seed: 0.3 + i * 0.21 }}
            />
          </button>
        ))}
      </div>

      <Dialog open={open !== null} onClose={() => setOpen(null)} labelledBy="print-caption" className="lightbox">
        {open !== null && (
          <figure className="lightbox__figure">
            <img src={photos[open].src} alt={photos[open].alt} />
            <figcaption id="print-caption" className="lightbox__caption">
              {photos[open].alt}
            </figcaption>
          </figure>
        )}
      </Dialog>
    </>
  )
}
