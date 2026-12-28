import { useCallback, useEffect, useRef, useState } from 'react'
import { anchorAlias, type BlogPost, type ContentVideo } from '../data/portfolio'
import { createInkEngine } from '../gl/engine'
import { attachEngine, detachEngine } from '../gl/store'
import { SmoothScroll } from '../lib/scroll'
import { Parallax } from '../lib/parallax'
import { setJump } from '../lib/nav'
import { currentTheme, type Theme } from '../lib/theme'
import { About, Career, Contact, Content, Resources } from './Chapters'
import { Booking } from './Booking'
import { readingTime } from '../lib/reading'
import { Dialog } from './Dialog'
import { Header } from './Header'
import { Hero } from './Hero'
import { PalettePicker } from './PalettePicker'
import { VideoViewer } from './VideoViewer'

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
  const [watching, setWatching] = useState<{ title: string; video: ContentVideo } | null>(null)
  const [reading, setReading] = useState<BlogPost | null>(null)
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
      const header = headerRef.current
      if (header) {
        const past = Math.min(1, Math.max(0, (go - 0.3) / 0.2))
        header.style.setProperty('--past-hero', past.toFixed(3))
        header.toggleAttribute('data-scrolled', scroll.current > 24)
        header.toggleAttribute('data-past', past > 0.5)
        // The first screen is a navy field: light text on it, for the menu.
        root.toggleAttribute('data-on-field', go < 0.81)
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
          <About />
          <Content onWatch={(title, video) => setWatching({ title, video })} />
          <Career />
          <Resources />
        </main>
        <Contact onTop={() => navigate('top')} onRead={setReading} />
      </div>

      <VideoViewer title={watching?.title ?? ''} video={watching?.video ?? null} onClose={() => setWatching(null)} />
      <PostReader post={reading} onClose={() => setReading(null)} />
      <Dialog open={booking} onClose={() => setBooking(false)} labelledBy="bookpage-title" className="bookpage">
        {booking && <Booking onBack={() => setBooking(false)} titleId="bookpage-title" />}
      </Dialog>
    </>
  )
}

function PostReader({ post, onClose }: { post: BlogPost | null; onClose: () => void }) {
  const hasTime = post?.date.includes('T')
  const date = post ? new Date(hasTime ? post.date : `${post.date}T12:00:00`) : null
  return (
    <Dialog open={post !== null} onClose={onClose} labelledBy="post-title" className="reader">
      {post && date && (
        <article className="reader__post">
          <button type="button" className="link reader__back" onClick={onClose}>
            <span aria-hidden="true">← </span>All posts
          </button>
          <h2 id="post-title" className="reader__title">
            {post.title}
          </h2>
          <p className="reader__meta">
            <time dateTime={post.date}>
              {new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(date)}
              {hasTime && (
                <>
                  {' · '}
                  {new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }).format(date)}
                </>
              )}
            </time>
            {' · '}
            {readingTime(post.body)}
          </p>
          <div className="reader__body">
            {post.body.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </article>
      )}
    </Dialog>
  )
}
