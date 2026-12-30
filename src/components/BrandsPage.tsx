import { useCallback, useEffect, useRef, useState } from 'react'
import { demos } from '../data/demos'
import { socialLinks, socialOrder } from '../data/portfolio'
import { Wordmark } from './Ink'
import { MaybeLink } from './links'
import { SocialIcon } from './SocialIcons'
import { composeHref, socialHref } from '../lib/links'

const STILL =
  new URLSearchParams(window.location.search).has('still') || window.matchMedia('(prefers-reduced-motion: reduce)').matches

const COUNT = demos.length
/** Where demo i sits: 0 = middle, -1 and 1 = beside it, and so on. It goes round. */
const place = (i: number, open: number) => {
  const d = (((i - open) % COUNT) + COUNT) % COUNT
  return d > COUNT / 2 ? d - COUNT : d
}

/** How long each demo stays in the middle before the carousel moves on. */
const STAY = 4500

/** A carousel that goes round by itself. All demos play, muted. */
function Demos() {
  const stage = useRef<HTMLDivElement>(null)
  const [{ open, last }, setPos] = useState({ open: 0, last: 0 })
  const [loud, setLoud] = useState(false)
  const [near, setNear] = useState(false)
  const [held, setHeld] = useState(false)
  const drag = useRef({ x: 0, on: false, moved: false })

  const go = useCallback((step: number) => setPos((p) => ({ open: (p.open + step + COUNT) % COUNT, last: p.open })), [])

  // All of them play while the carousel is on screen. Only the middle one can have sound.
  useEffect(() => {
    stage.current!.querySelectorAll('video').forEach((v, i) => {
      v.muted = !(i === open && loud && near)
      if (!near) v.pause()
      else if (!STILL || (i === open && loud)) v.play().catch(() => {})
      else v.pause()
    })
  }, [open, loud, near])

  // It moves on by itself. It stops under the mouse, in a drag, and while a demo has sound.
  useEffect(() => {
    if (STILL || !near || held || loud) return
    const timer = window.setInterval(() => {
      if (!stage.current!.parentElement!.querySelector(':focus-visible')) go(1)
    }, STAY)
    return () => window.clearInterval(timer)
  }, [open, near, held, loud, go])

  useEffect(() => {
    const el = stage.current!
    const seen = new IntersectionObserver(
      ([e]) => {
        setNear(e.isIntersecting)
        if (!e.isIntersecting) setLoud(false)
      },
      { threshold: 0.25 },
    )
    seen.observe(el)
    // Two fingers sideways on a trackpad: one video per swipe.
    let quiet = 0
    let busy = false
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      window.clearTimeout(quiet)
      quiet = window.setTimeout(() => (busy = false), 140)
      if (busy || Math.abs(e.deltaX) < 8) return
      busy = true
      go(Math.sign(e.deltaX))
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      window.clearTimeout(quiet)
      seen.disconnect()
      el.removeEventListener('wheel', wheel)
    }
  }, [go])

  const pull = (px: number) => stage.current!.style.setProperty('--pull', `${px}px`)
  const drop = (x: number, type: string, cancelled = false) => {
    if (!drag.current.on) return
    drag.current.on = false
    const dx = x - drag.current.x
    delete stage.current!.dataset.drag
    if (type !== 'mouse') setHeld(false)
    pull(0)
    if (!cancelled && Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
  }

  const press = (i: number) => {
    if (drag.current.moved) return
    if (i !== open) go(place(i, open))
    else if (loud) setLoud(false)
    else if (!demos[i].silent) {
      stage.current!.querySelectorAll('video')[i].currentTime = 0
      setLoud(true)
    }
  }

  return (
    <section
      className="demos"
      aria-roledescription="carousel"
      aria-label="Demos"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1)
        if (e.key === 'ArrowLeft') go(-1)
      }}
    >
      <h2>Demos</h2>
      <div
        ref={stage}
        className="demos__stage"
        onPointerDown={(e) => {
          if (e.button !== 0) return
          drag.current = { x: e.clientX, on: true, moved: false }
          setHeld(true)
        }}
        onPointerMove={(e) => {
          const d = drag.current
          // A mouse that really moves, not the page sliding under a resting one.
          if (e.pointerType === 'mouse' && !d.on && (e.movementX || e.movementY)) setHeld(!!(e.target as Element).closest('button'))
          if (!d.on) return
          const dx = e.clientX - d.x
          if (!d.moved && Math.abs(dx) > 6) {
            d.moved = true
            stage.current!.dataset.drag = ''
            stage.current!.setPointerCapture(e.pointerId)
          }
          if (d.moved) pull(dx)
        }}
        onPointerUp={(e) => drop(e.clientX, e.pointerType)}
        onPointerCancel={(e) => drop(e.clientX, e.pointerType, true)}
        onPointerLeave={() => setHeld(false)}
      >
        {demos.map((d, i) => {
          const at = place(i, open)
          const middle = at === 0
          return (
            <button
              key={d.id}
              type="button"
              data-at={at}
              // Going round the back: fade in on the other side, do not fly across.
              data-round={Math.abs(at - place(i, last)) > 2 || undefined}
              aria-label={d.alt}
              aria-pressed={middle ? loud : undefined}
              tabIndex={middle ? 0 : -1}
              onClick={() => press(i)}
            >
              <video src={`/videos/demos/${d.id}.mp4`} poster={`/videos/demos/${d.id}.jpg`} preload="none" muted loop playsInline />
              {!d.silent && (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />
                  {middle && loud ? <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" /> : <path d="M16 9.5l5 5M21 9.5l-5 5" />}
                </svg>
              )}
            </button>
          )
        })}
      </div>
      <div className="demos__turn">
        <button type="button" aria-label="Previous demo" onClick={() => go(-1)}>
          <svg viewBox="0 0 20 12" aria-hidden="true">
            <path d="M19 6H1M5.5 1.5 1 6l4.5 4.5" />
          </svg>
        </button>
        <button type="button" aria-label="Next demo" onClick={() => go(1)}>
          <svg viewBox="0 0 20 12" aria-hidden="true">
            <path d="M1 6h18M14.5 1.5 19 6l-4.5 4.5" />
          </svg>
        </button>
      </div>
    </section>
  )
}

function Photo({ soft = false }: { soft?: boolean }) {
  const end = soft ? '-soft.jpg' : '.jpg'
  return (
    <picture className={soft ? 'cover__soft' : undefined}>
      <source media="(max-aspect-ratio: 1/1)" srcSet={`/images/brands-tall${end}`} />
      <img src={`/images/brands-wide${end}`} alt={soft ? '' : 'Ali at a café table with his laptop and a coffee'} fetchPriority={soft ? 'low' : 'high'} />
    </picture>
  )
}

export function BrandsPage() {
  const page = useRef<HTMLElement>(null)

  // --p goes from 0 (photo) to 1 (demos). The photo stays put, softens and
  // darkens, and the demos come up over it.
  useEffect(() => {
    const move = () => page.current?.style.setProperty('--p', Math.min(1, Math.max(0, window.scrollY / window.innerHeight)).toFixed(3))
    move()
    window.addEventListener('scroll', move, { passive: true })
    window.addEventListener('resize', move)
    return () => {
      window.removeEventListener('scroll', move)
      window.removeEventListener('resize', move)
    }
  }, [])

  return (
    <main ref={page}>
      <header className="cover">
        <Photo />
        <Photo soft />
        <div className="cover__name">
          <h1>
            <a href="/" aria-label="Ali Mohsin, go to alimohsin.com">
              <Wordmark />
            </a>
          </h1>
          <a className="cover__mail" href={composeHref('Brand deal', '')} target="_blank" rel="noopener noreferrer">
            {socialLinks.email.href}
          </a>
        </div>
        <button
          type="button"
          className="cover__down"
          onClick={() => document.querySelector('.demos')!.scrollIntoView({ behavior: STILL ? 'auto' : 'smooth' })}
        >
          <svg viewBox="0 0 12 20" aria-hidden="true">
            <path d="M6 1v18M1.5 14.5 6 19l4.5-4.5" />
          </svg>
          View Work
        </button>
        <ul className="cover__social">
          {socialOrder
            .filter((key) => key !== 'email')
            .map((key) => (
              <li key={key}>
                <MaybeLink href={socialHref(key)} title={socialLinks[key].label}>
                  <SocialIcon name={key} />
                  <span className="cover__label">{socialLinks[key].label}</span>
                </MaybeLink>
              </li>
            ))}
        </ul>
      </header>
      <Demos />
    </main>
  )
}
