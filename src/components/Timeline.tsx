import { useEffect, useRef, useState } from 'react'
import { goTo } from '../lib/nav'

const CLIPS = [
  ['top', 'Start'],
  ['about', 'About'],
  ['content', 'Content'],
  ['career', 'Career'],
  ['resources', 'Resources'],
  ['contact', 'Contact'],
] as const

/**
 * The page as a video timeline (Ali, 2026-12-28: "ai content tech"): one clip
 * for each section, as long as the section is, and a playhead that follows
 * the scroll. A click jumps to the clip.
 */
export function Timeline() {
  const head = useRef<HTMLSpanElement>(null)
  const time = useRef<HTMLSpanElement>(null)
  const [clips, setClips] = useState<number[]>([])
  const [on, setOn] = useState(0)

  useEffect(() => {
    let raf = 0
    let shown = -1
    let spans: number[] = []
    const measure = () => {
      const page = document.querySelector('.scroller')
      if (!page) return
      const top = page.getBoundingClientRect().top
      const starts = CLIPS.map(([id]) => (document.getElementById(id)?.getBoundingClientRect().top ?? 0) - top)
      const total = page.getBoundingClientRect().height
      spans = starts.map((s, i) => ((starts[i + 1] ?? total) - s) / total)
      setClips(spans)
    }
    const watch = new ResizeObserver(measure)
    const page = document.querySelector('.scroller')
    if (page) watch.observe(page)
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const room = document.documentElement.scrollHeight - window.innerHeight
      const k = room > 0 ? Math.min(1, Math.max(0, window.scrollY / room)) : 0
      if (Math.abs(k - shown) < 0.0002) return
      shown = k
      if (head.current) head.current.style.left = `${k * 100}%`
      // The whole page is a one-minute video at 30 frames a second.
      const f = Math.round(k * 1800)
      const two = (n: number) => String(n).padStart(2, '0')
      if (time.current) time.current.textContent = `${two(Math.floor(f / 1800))}:${two(Math.floor(f / 30) % 60)}:${two(f % 30)}`
      let sum = 0
      setOn(Math.max(0, spans.findIndex((s) => (sum += s) > k)))
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      watch.disconnect()
    }
  }, [])

  return (
    <nav className="timeline" aria-label="Page timeline">
      <span ref={time} className="timeline__time" aria-hidden="true">
        00:00:00
      </span>
      <div className="timeline__track">
        {CLIPS.map(([id, label], i) => (
          <button
            key={id}
            type="button"
            className="timeline__clip"
            style={{ flexGrow: clips[i] ?? 1 }}
            aria-label={label}
            aria-current={on === i || undefined}
            onClick={() => goTo(id)}
          />
        ))}
        <span ref={head} className="timeline__head" aria-hidden="true" />
      </div>
    </nav>
  )
}
