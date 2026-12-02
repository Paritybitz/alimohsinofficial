import { useEffect, useRef } from 'react'
import type { PlaneOptions } from '../gl/engine'
import { registerPlane } from '../gl/store'
import { urduName, wordmark } from '../data/brandMarks'

interface InkImageProps {
  src: string
  alt: string
  width: number
  height: number
  kind?: 'photo' | 'ink'
  className?: string
  eager?: boolean
  options?: Omit<PlaneOptions, 'kind' | 'src'>
}

/**
 * A real <img> (for layout, accessibility and the no-WebGL fallback) that
 * the ink engine draws over: an ink-wash print that floods with colour on
 * hover, or an ink drawing that soaks up into the paper.
 */
export function InkImage({ src, alt, width, height, kind = 'photo', className = '', eager, options }: InkImageProps) {
  const ref = useRef<HTMLImageElement>(null)
  const opts = useRef(options)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    return registerPlane(el, { kind, src, ...opts.current })
  }, [kind, src])

  return (
    <img
      ref={ref}
      className={`ink-img ink-img--${kind} ${className}`}
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
    />
  )
}

/** One brush stroke drawn round: stands in where a project has no image. */
export function InkEnso({ seed, className = '', label }: { seed: number; className?: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    return registerPlane(el, { kind: 'enso', seed })
  }, [seed])
  return <div ref={ref} className={`ink-enso ${className}`} role="img" aria-label={label} />
}

/** "Ali Mohsin" in the Cut nib lettering, with the slanted o. */
export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox={wordmark.viewBox} aria-hidden="true" focusable="false">
      <g transform={wordmark.transform} fill="currentColor">
        {wordmark.paths.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
    </svg>
  )
}

/** علی محسن in calligraphy. */
export function UrduName({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox={urduName.viewBox} role="img" aria-label="علی محسن" lang="ur">
      <g transform={urduName.transform} fill="currentColor">
        {urduName.paths.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
    </svg>
  )
}
