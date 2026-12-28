import { useEffect, useRef } from 'react'
import type { Tool } from '../data/portfolio'

/**
 * A short silent demo in a tool's tile, drawn like the panels in Ali's reels.
 * One demo plays at a time, so the page stays calm. A click plays or pauses.
 */
export function ToolDemo({ name, demo, state, turn, onToggle, onEnd }: {
  name: string
  demo: Tool['demo']
  /** 'rest' = the still picture. */
  state: 'play' | 'pause' | 'rest'
  /** Goes up by one for each new turn, so the same demo can play again. */
  turn: number
  onToggle: () => void
  onEnd: () => void
}) {
  const video = useRef<HTMLVideoElement>(null)
  const playing = state === 'play'

  useEffect(() => {
    const el = video.current
    if (!el) return
    if (state === 'play') el.play().catch(() => {})
    else el.pause()
    if (state === 'rest' && el.currentTime > 0) el.load()
  }, [state, turn])

  // Back to the still picture, then the next demo has its turn.
  const ended = () => {
    video.current?.load()
    onEnd()
  }

  return (
    <button
      type="button"
      className="tool__demo"
      data-playing={playing || undefined}
      aria-label={`${playing ? 'Pause' : 'Play'} the ${name} demo`}
      onClick={onToggle}
    >
      <video ref={video} src={demo.src} width={864} height={640} muted playsInline preload="metadata" poster={demo.poster} onEnded={ended} aria-hidden="true" />
      <span className="visually-hidden">{demo.alt}</span>
      <span className="tool__play" aria-hidden="true">
        <svg viewBox="0 0 12 12">{playing ? <path d="M2 1h3v10H2zM7 1h3v10H7z" /> : <path d="M2 1l9 5-9 5z" />}</svg>
      </span>
    </button>
  )
}
