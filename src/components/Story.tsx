import { useEffect, useRef, useState } from 'react'
import { story } from '../data/portfolio'
import { createStory } from '../gl/story'

const still =
  new URLSearchParams(window.location.search).has('still') || window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * How Ali works, in four pictures and four short lines (Ali, 2026-12-28).
 * The section is pinned; Site.tsx writes the place in the story on it.
 * Without WebGL the four lines stand under each other.
 */
export function Story() {
  const ref = useRef<HTMLCanvasElement>(null)
  const [plain, setPlain] = useState(false)

  useEffect(() => {
    if (!ref.current) return
    const live = createStory(ref.current, still)
    if (!live) {
      setPlain(true)
      return
    }
    const paint = () => live.setColors(getComputedStyle(ref.current!).getPropertyValue('--paper').trim())
    paint()
    window.addEventListener('themechange', paint)
    return () => {
      window.removeEventListener('themechange', paint)
      live.destroy()
    }
  }, [])

  return (
    <section className={`story ${plain ? 'story--plain' : ''}`} aria-label="How it works" data-step="0">
      <span className="story__at" id="how" />
      <div className="story__stage">
        {!plain && <canvas ref={ref} className="story__scene" aria-hidden="true" />}
        <ol className="story__lines">
          {story.steps.map((s) => (
            <li key={s.title}>
              <h2>{s.title}</h2>
              <p>{s.line}</p>
            </li>
          ))}
        </ol>
        <div className="story__dots" aria-hidden="true">
          {story.steps.map((s) => (
            <i key={s.title} />
          ))}
        </div>
        <p className="story__note">
          {story.note}{' '}
          <a className="link" href={story.reel} target="_blank" rel="noopener noreferrer">
            {story.watch}
            <span aria-hidden="true"> ↗</span>
          </a>
        </p>
      </div>
    </section>
  )
}
