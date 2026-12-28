import { useEffect, useRef, useState } from 'react'
import { story } from '../data/portfolio'
import { createStory } from '../gl/story'
import { Dialog } from './Dialog'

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
  const [demo, setDemo] = useState(false)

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
          <button type="button" className="link" aria-haspopup="dialog" onClick={() => setDemo(true)}>
            {story.watch}
          </button>
        </p>
      </div>
      <Dialog open={demo} onClose={() => setDemo(false)} labelledBy="demo-caption" className="viewer">
        {demo && (
          <>
            <div className="viewer__stage">
              <div className="viewer__video" data-content>
                <video src={story.video.src} poster={story.video.poster} width={1080} height={1350} autoPlay muted playsInline controls />
              </div>
            </div>
            <div className="viewer__bar viewer__bar--video">
              <p id="demo-caption" className="viewer__caption">
                {story.caption}
              </p>
            </div>
          </>
        )}
      </Dialog>
    </section>
  )
}
