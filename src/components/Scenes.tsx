import { useEffect, useRef } from 'react'
import { sections, type ContentVideo } from '../data/portfolio'
import { getEngine } from '../gl/store'
import { InkImage } from './Ink'

/*
 * The work, one scene per screen (Ali, 2026-12-11, after amanzeb.com: "ultimate
 * use of webgl and artistic thought"). Each piece gets the whole screen: the
 * picture in the middle, a small label and a title bottom left, one action
 * bottom right. As a scene comes into view, ink rings fall on the water around
 * the picture and the water turns at two corners, so the ink frames it.
 *
 * Size rule (Ali, 2026-12-11): a picture is never drawn larger than its own
 * pixels. --w and --h carry the natural size; the CSS caps at both.
 */

interface Scene {
  key: string
  kicker: string
  title: string
  src: string
  width: number
  height: number
  action: { label: string; href?: string; watch?: ContentVideo }
}

function buildScenes(): Scene[] {
  const { reels, brands } = sections.content
  const out: Scene[] = []
  for (const b of brands) {
    b.videos?.forEach((v, i) => {
      out.push({
        key: v.src,
        kicker: i === 0 ? 'Paid ad' : 'Paid ad, second cut',
        title: b.name,
        src: v.poster,
        width: 540,
        height: 960,
        action: { label: 'Watch film', watch: v },
      })
    })
  }
  for (const r of reels) {
    out.push({
      key: r.href,
      kicker: `${r.views} views`,
      title: r.title,
      src: r.cover,
      width: 562,
      height: 1000,
      action: { label: 'View reel', href: r.href },
    })
  }
  return out
}

const SCENES = buildScenes()
const pad = (n: number) => String(n).padStart(2, '0')

/** Ink rings around the frame, then two whirlpools at opposite corners. */
function frameInk(el: HTMLElement, i: number) {
  const engine = getEngine()
  if (!engine) return
  const r = el.getBoundingClientRect()
  if (r.bottom < 0 || r.top > window.innerHeight) return
  const small = window.innerWidth < 640
  const gap = small ? 10 : 18
  const pts: [number, number][] = []
  const n = small ? 3 : 4
  for (let k = 0; k <= n; k++) {
    const t = k / n
    pts.push([r.left + r.width * t, r.top - gap], [r.left + r.width * t, r.bottom + gap])
  }
  for (let k = 1; k < n + 2; k++) {
    const t = k / (n + 2)
    pts.push([r.left - gap, r.top + r.height * t], [r.right + gap, r.top + r.height * t])
  }
  pts.forEach(([x, y], k) => {
    window.setTimeout(() => engine.drop(x, y, { count: 5, radius: small ? 0.012 : 0.011, ink: 0.9, interval: 0.09 }), k * 45)
  })
  const dir = i % 2 ? -1 : 1
  window.setTimeout(() => {
    engine.swirl(r.left, r.top, { radius: r.width * 0.35, strength: 8, duration: 2, dir })
    engine.swirl(r.right, r.bottom, { radius: r.width * 0.35, strength: 8, duration: 2, dir: -dir })
  }, 300)
}

export function Scenes({ onWatch }: { onWatch: (title: string, video: ContentVideo) => void }) {
  const list = useRef<HTMLOListElement>(null)

  useEffect(() => {
    const root = list.current
    if (!root || !('IntersectionObserver' in window)) return
    const last = new Map<Element, number>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          const now = performance.now()
          if (now - (last.get(e.target) ?? -1e9) < 4000) continue
          last.set(e.target, now)
          const frame = e.target.querySelector<HTMLElement>('.scene__frame')
          const i = Number((e.target as HTMLElement).dataset.i ?? 0)
          if (frame) frameInk(frame, i)
        }
      },
      { threshold: 0.6 },
    )
    root.querySelectorAll('.scene').forEach((s) => io.observe(s))
    return () => io.disconnect()
  }, [])

  return (
    <ol ref={list} className="scenes">
      {SCENES.map((s, i) => (
        <li
          key={s.key}
          className="scene"
          data-i={i}
          style={{ '--w': `${s.width}px`, '--h': `${s.height}px`, '--ar': `${s.width} / ${s.height}` } as React.CSSProperties}
        >
          <figure className="scene__frame" data-ink-hover>
            <InkImage src={s.src} alt="" width={s.width} height={s.height} options={{ tone: 'color', seed: 0.21 + i * 0.13 }} />
          </figure>
          <div className="scene__text">
            <p className="scene__kicker">{s.kicker}</p>
            <h3 className="scene__title">{s.title}</h3>
          </div>
          <div className="scene__act">
            {s.action.watch ? (
              <button
                type="button"
                className="link scene__link"
                aria-haspopup="dialog"
                onClick={() => onWatch(s.title, s.action.watch!)}
              >
                {s.action.label}
                <span aria-hidden="true"> ▸</span>
              </button>
            ) : (
              <a className="link scene__link" href={s.action.href} target="_blank" rel="noopener noreferrer">
                {s.action.label}
                <span aria-hidden="true"> ↗</span>
                <span className="visually-hidden"> (opens Instagram)</span>
              </a>
            )}
            <span className="scene__count" aria-hidden="true">
              {pad(i + 1)} / {pad(SCENES.length)}
            </span>
          </div>
        </li>
      ))}
    </ol>
  )
}
