import type { ReactNode } from 'react'
import { goTo } from '../lib/nav'

/**
 * The one call to action: book a free call (leads redesign, 2026-12-11).
 * Red ink words with a brush line under them, never a glossy button
 * (Ali, 2026-12-05). It is a real link to #book, so it also works as a
 * shared link and with the keyboard.
 */
export function Cta({ children, to = 'book', className = '' }: { children: ReactNode; to?: string; className?: string }) {
  return (
    <a
      className={`cta ${className}`}
      href={`#${to}`}
      onClick={(e) => {
        e.preventDefault()
        goTo(to)
      }}
    >
      <span className="cta__words">{children}</span>
      <span className="cta__arrow" aria-hidden="true">
        →
      </span>
    </a>
  )
}

/** A quiet in-page jump ("See the work"). */
export function Jump({ children, to, className = '' }: { children: ReactNode; to: string; className?: string }) {
  return (
    <a
      className={`link ${className}`}
      href={`#${to}`}
      onClick={(e) => {
        e.preventDefault()
        goTo(to)
      }}
    >
      {children}
      <span aria-hidden="true"> ↓</span>
    </a>
  )
}
