import type { InkEngine, PlaneOptions } from './engine'

/**
 * Lets components register planes before the engine exists (React runs
 * child effects before the parent's), and keeps working with no engine.
 */
let engine: InkEngine | null = null
const pending = new Map<HTMLElement, { opts: PlaneOptions; release?: () => void }>()

export function attachEngine(next: InkEngine | null) {
  engine = next
  if (!engine) return
  for (const [el, entry] of pending) entry.release = engine.register(el, entry.opts)
}

export function detachEngine() {
  for (const entry of pending.values()) {
    entry.release?.()
    entry.release = undefined
  }
  engine = null
}

export function registerPlane(el: HTMLElement, opts: PlaneOptions): () => void {
  const entry: { opts: PlaneOptions; release?: () => void } = { opts }
  pending.set(el, entry)
  if (engine) entry.release = engine.register(el, opts)
  return () => {
    entry.release?.()
    pending.delete(el)
  }
}

export function getEngine() {
  return engine
}
