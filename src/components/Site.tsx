import { useCallback, useEffect, useRef, useState } from 'react'
import { anchorAlias } from '../data/portfolio'
import { createInkEngine } from '../gl/engine'
import { attachEngine, detachEngine } from '../gl/store'
import { SmoothScroll } from '../lib/scroll'
import { Parallax } from '../lib/parallax'
import { setJump } from '../lib/nav'
import { currentTheme, type Theme } from '../lib/theme'
import { Contact, Tools } from './Chapters'
import { Booking } from './Booking'
import { Dialog } from './Dialog'
import { Header } from './Header'
import { Hero } from './Hero'
import { PalettePicker } from './PalettePicker'
import { Story } from './Story'

/** Blocks of text the automatic ink drops keep away from. */
const NO_INTRO_INK = true

const QUIET =
  '.hero__block, .bar, .head__main, .about__lead, .about__body, .partner, .reel__title, .reel__meta, .brands, .roles, .career__links, .tool__text, .contact__text, .booking, .call, .notes, .colophon'

/**
 * The page: a fixed ink canvas behind, a fixed header, and the content,
 * which one frame loop scrolls and draws so text and ink never drift apart.
 */
export function Site() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const headerRef = useRef<HTMLElement>(null)
  const scrollRef = useRef<SmoothScroll | null>(null)
  const [tools, setTools] = useState(false)
  // "Book a call" opens the booking as its own page, like amanzeb.com/book (Ali, 2026-12-11).
  const [booking, setBooking] = useState(false)

  useEffect(() => {
    const root = document.documentElement
    const engine = canvasRef.current ? createInkEngine(canvasRef.current) : null
    if (engine) {
      root.classList.add('gl')
      engine.setTheme(currentTheme())
      attachEngine(engine)
    }
    const scroll = new SmoothScroll(contentRef.current!)
    scrollRef.current = scroll
    const parallax = new Parallax(contentRef.current!)
    const hero = document.querySelector<HTMLElement>('.hero')
    const stage = document.querySelector<HTMLElement>('.hero__stage')
    const story = document.querySelector<HTMLElement>('.story')
    const band = document.querySelector<HTMLElement>('.contact .head')
    const scene = document.querySelector<HTMLElement>('.story__stage')

    const onTheme = (e: Event) => engine?.setTheme((e as CustomEvent<{ theme: Theme }>).detail.theme)
    window.addEventListener('themechange', onTheme)

    let raf = 0
    let last = performance.now()
    let lastQuiet = 0
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      scroll.update(dt)
      parallax.update(scroll.current)
      // The first screen stays in place while the scroll flies through it.
      const pinned = hero ? hero.offsetHeight - window.innerHeight : 0
      const go = pinned > 0 ? Math.min(1, Math.max(0, scroll.current / pinned)) : 0
      if (hero && stage && pinned > 0) {
        stage.style.transform = `translate3d(0, ${go * pinned}px, 0)`
        hero.dataset.go = go.toFixed(4)
        hero.style.setProperty('--go', go.toFixed(4))
      }
      // The story stays in place too: -1 to 0 on the way in, then one picture for each step.
      let onStory = false
      if (story && scene) {
        const h = window.innerHeight
        const run = story.offsetHeight - scene.offsetHeight
        const into = scroll.current - story.offsetTop
        if (run > 0) {
          const at = Math.min(run, Math.max(0, into))
          const place = into < 0 ? Math.max(-1, into / h) : (at / run) * 3
          scene.style.transform = `translate3d(0, ${at}px, 0)`
          story.dataset.go = place.toFixed(4)
          story.dataset.step = into < h * -0.35 ? '' : String(Math.min(3, Math.floor(Math.max(0, place) + 0.48)))
        }
        // The calendar's title band is the same navy, right under the story.
        onStory = into < story.offsetHeight + (band?.offsetHeight ?? 0) - 40
      }
      const header = headerRef.current
      if (header) {
        const past = Math.min(1, Math.max(0, (go - 0.3) / 0.2))
        header.style.setProperty('--past-hero', past.toFixed(3))
        header.toggleAttribute('data-scrolled', scroll.current > 24)
        header.toggleAttribute('data-past', past > 0.5)
        // The first screen is a navy field: light text on it, for the menu.
        root.toggleAttribute('data-on-field', onStory || go < 0.8)
      }
      // Twice a second, tell the engine where text is, so its own drops stay clear.
      if (engine && now - lastQuiet > 120) {
        lastQuiet = now
        const h = window.innerHeight
        engine.setQuietAreas(
          [...document.querySelectorAll(QUIET)]
            .map((el) => el.getBoundingClientRect())
            .filter((r) => r.bottom > 0 && r.top < h),
        )
      }
      engine?.frame(dt, scroll.current, scroll.velocity)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)

    // The first ink rings under the studio photo are off (Ali, 2026-12-11: "too much going on").
    const intro = window.setTimeout(() => {
      const photo = document.querySelector('.hero__photo') ?? document.querySelector('.hero__cliff')
      if (!engine || !photo || NO_INTRO_INK) return
      const r = photo.getBoundingClientRect()
      const small = window.innerWidth < 640
      engine.drop(r.left + r.width * 0.5, r.bottom - r.height * 0.04, { count: small ? 11 : 14, radius: small ? 0.022 : 0.03, ink: 0.9, interval: 0.09 })
    }, 2400)

    // A link to a section (alimohsin.com/#resources, or /resources which redirects here) opens on it.
    // It tries again while images and fonts settle, and stops once the visitor scrolls.
    // Old links to removed sections (#work) land on Services.
    const raw = window.location.hash.slice(1)
    const hash = anchorAlias[raw] ?? raw
    const jumps: number[] = []
    const stopJumps = () => jumps.forEach((id) => window.clearTimeout(id))
    if (hash === 'book') setBooking(true)
    else if (hash === 'resources') setTools(true)
    else if (hash && hash !== 'top' && document.getElementById(hash)) {
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
      const jumpTo = () => {
        const el = document.getElementById(hash)
        if (el) window.scrollTo({ top: el.getBoundingClientRect().top + scroll.current - (hash === 'book' ? 96 : 16), behavior: 'instant' as ScrollBehavior })
      }
      for (const ms of [60, 400, 1200, 2600]) jumps.push(window.setTimeout(jumpTo, ms))
      window.addEventListener('wheel', stopJumps, { once: true, passive: true })
      window.addEventListener('touchstart', stopJumps, { once: true, passive: true })
      window.addEventListener('keydown', stopJumps, { once: true })
    }

    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(intro)
      stopJumps()
      window.removeEventListener('themechange', onTheme)
      parallax.destroy()
      scroll.destroy()
      detachEngine()
      engine?.destroy()
      root.classList.remove('gl')
    }
  }, [])

  const navigate = useCallback((target: string) => {
    const id = anchorAlias[target] ?? target
    if (id === 'book') {
      setBooking(true)
      return
    }
    if (id === 'resources') {
      setTools(true)
      return
    }
    if (id === 'top') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
      return
    }
    const el = document.getElementById(id)
    // The calendar sits under a tall red title: land on the calendar itself.
    if (el && scrollRef.current) scrollRef.current.scrollToElement(el, id === 'book' ? 96 : 16)
  }, [])

  useEffect(() => {
    setJump(navigate)
    return () => setJump(null)
  }, [navigate])

  return (
    <>
      <canvas ref={canvasRef} className="ink-canvas" aria-hidden="true" />
      <a className="skip" href="#book" onClick={(e) => { e.preventDefault(); navigate('book') }}>
        Skip to booking a call
      </a>
      <Header ref={headerRef} />
      {import.meta.env.VITE_PALETTES && <PalettePicker />}
      <div ref={contentRef} className="scroller">
        <main>
          <Hero />
          <Story />
        </main>
        <Contact onTop={() => navigate('top')} onTools={() => setTools(true)} />
      </div>

      <Dialog open={tools} onClose={() => setTools(false)} labelledBy="resources-title" className="toolspage">
        {tools && <Tools onBack={() => setTools(false)} />}
      </Dialog>
      <Dialog open={booking} onClose={() => setBooking(false)} labelledBy="bookpage-title" className="bookpage">
        {booking && <Booking onBack={() => setBooking(false)} titleId="bookpage-title" />}
      </Dialog>
    </>
  )
}
