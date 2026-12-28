import { useEffect, useRef, useState } from 'react'
import { demo } from '../data/portfolio'
import { SectionHead } from './SectionHead'

const still =
  new URLSearchParams(window.location.search).has('still') || window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** When each message appears, in seconds. The last one is the text to the manager. */
const BEATS = [0.2, 1.1, 2.1, 2.7, 3.6, 4.2, 5.1, 6.1]

/**
 * The shift-cover agent, replayed with the words of the real demo run
 * (dmv-builds/ep01). It plays once when it comes into view. Ali, 2026-12-28:
 * the site is for business owners, so the first thing after his name is one
 * job that gets done. It must always be called a demo.
 */
export function ShiftDemo() {
  const ref = useRef<HTMLDivElement>(null)
  const [run, setRun] = useState(0)
  const [beat, setBeat] = useState(still ? BEATS.length : 0)

  useEffect(() => {
    if (still || !ref.current) return
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        seen.disconnect()
        setRun((n) => n || 1)
      },
      { rootMargin: '0px 0px -30% 0px' },
    )
    seen.observe(ref.current)
    return () => seen.disconnect()
  }, [])

  useEffect(() => {
    if (!run) return
    const timers = BEATS.map((s, i) => window.setTimeout(() => setBeat(i + 1), s * 1000))
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [run])

  const on = (n: number) => (beat >= n ? 'is-on' : undefined)
  const replay = () => {
    setBeat(0)
    setRun((n) => n + 1)
  }

  return (
    <section className="chapter demo" id="demo" aria-labelledby="demo-title">
      <SectionHead label="Demo" title={demo.title} titleId="demo-title" />
      <p className="demo__line" data-drift="0.1">{demo.line}</p>
      <div className="demo__stage" ref={ref}>
        <article className="demo__card" data-drift="0.05">
          <h3>Your team chat</h3>
          <p className={`msg ${on(1) ?? ''}`}>
            <b>Yusuf</b>hey guys I can’t make my shift wednesday, doctor’s appointment
          </p>
          <dl className="demo__shift">
            <dt>Wednesday, 5 PM to 11 PM</dt>
            <dd className={beat >= 1 ? 'is-out' : undefined}>Yusuf</dd>
            <dd className={`demo__new ${on(7) ?? ''}`}>Noor</dd>
            <dd>Dani</dd>
          </dl>
        </article>
        <article className="demo__card" data-drift="-0.03">
          <h3>The agent asks who is free</h3>
          <p className={`msg msg--agent ${on(2) ?? ''}`}>Hey Layla, can you cover Wednesday 5 PM to 11 PM?</p>
          <p className={`msg msg--none ${on(3) ?? ''}`}>No answer</p>
          <p className={`msg msg--agent ${on(4) ?? ''}`}>Hey Hamza, can you cover?</p>
          <p className={`msg msg--reply ${on(5) ?? ''}`}>nah I have class till 8, sorry</p>
          <p className={`msg msg--agent ${on(6) ?? ''}`}>Hey Noor, can you cover?</p>
          <p className={`msg msg--reply ${on(7) ?? ''}`}>ya I got it 👍</p>
        </article>
        <article className="demo__card demo__card--you" data-drift="0.07">
          <h3>You get one text</h3>
          <p className={`msg msg--done ${on(8) ?? ''}`}>
            Wednesday 5 PM to 11 PM: covered. Noor is in for Yusuf. Asked 3 people. Nothing for you to do.
          </p>
        </article>
      </div>
      <p className="demo__note">
        {demo.note}{' '}
        <a className="link" href={demo.reel} target="_blank" rel="noopener noreferrer">
          Watch the reel<span aria-hidden="true"> ↗</span>
        </a>
        {!still && (
          <button type="button" className="link" onClick={replay}>
            Play again
          </button>
        )}
      </p>
    </section>
  )
}
