import { useEffect, useRef, useState } from 'react'
import { sections } from '../data/portfolio'
import { Header } from './Header'
import { ToolDemo } from './ToolDemo'

const external = { target: '_blank', rel: 'noopener noreferrer' } as const

/**
 * alimohsin.com/tools: every free tool, on its own page so the front page
 * stays about the owner's problem (Ali, 2026-12-28: "keep it discreet").
 * A new tool = one entry in sections.resources.items.
 */
export function ToolsPage() {
  const bar = useRef<HTMLElement>(null)
  const { title } = sections.resources
  const items = sections.resources.items.filter((r) => r.links[0]?.href)
  // Rows of three, or of two when three would leave one tile alone.
  const columns = items.length === 2 || items.length === 4 ? 2 : 3
  useEffect(() => {
    const onScroll = () => bar.current?.toggleAttribute('data-scrolled', window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  // One demo at a time: the next one on screen starts when this one ends.
  const grid = useRef<HTMLUListElement>(null)
  const shares = useRef<number[]>([])
  const [now, setNow] = useState({ i: -1, turn: 0, on: !window.matchMedia('(prefers-reduced-motion: reduce)').matches })
  useEffect(() => {
    const tiles = [...(grid.current?.querySelectorAll('video') ?? [])]
    const watch = new IntersectionObserver(
      (entries) => {
        for (const e of entries) shares.current[tiles.indexOf(e.target as HTMLVideoElement)] = e.intersectionRatio
        const best = shares.current.findIndex((s) => s >= 0.75)
        setNow((n) => (best >= 0 && !(shares.current[n.i] >= 0.5) ? { ...n, i: best, turn: n.turn + 1 } : n))
      },
      // The top bar covers the first 80 px.
      { rootMargin: '-80px 0px 0px', threshold: [0, 0.25, 0.5, 0.75, 1] },
    )
    tiles.forEach((t) => watch.observe(t))
    return () => watch.disconnect()
  }, [])
  const next = () =>
    setNow((n) => {
      const order = items.map((_, k) => (n.i + 1 + k) % items.length)
      return { ...n, i: order.find((k) => shares.current[k] >= 0.5) ?? n.i, turn: n.turn + 1 }
    })
  const toggle = (i: number) => setNow((n) => (n.i === i && n.on ? { ...n, on: false } : { i, turn: n.turn + 1, on: true }))

  return (
    <>
      <Header ref={bar} away />
      <main className="toolspage">
        <h1 className="toolspage__title">{title}</h1>
        <ul ref={grid} className={`tools tools--${columns}`}>
          {items.map((r, i) => (
            <li key={r.name} className="tool">
              <div className="tool__text">
                <p className="tool__kicker">{r.kicker}</p>
                <h2 className="tool__name">{r.name}</h2>
                <p className="tool__line">{r.line}</p>
                <p className="tool__links">
                  {r.links.map((l) => (
                    <a key={l.href} className="link" href={l.href} {...external}>
                      {l.label}
                      <span aria-hidden="true"> {l.icon}</span>
                    </a>
                  ))}
                </p>
              </div>
              <div className="tool__media">
                <ToolDemo name={r.name} demo={r.demo} state={now.i !== i ? 'rest' : now.on ? 'play' : 'pause'} turn={now.turn} onToggle={() => toggle(i)} onEnd={next} />
              </div>
            </li>
          ))}
        </ul>
      </main>
      <footer className="toolspage__foot">
        <div className="colophon">
          <p>© 2026 Ali Mohsin</p>
          <a className="link" href="/">
            alimohsin.com
          </a>
        </div>
      </footer>
    </>
  )
}
