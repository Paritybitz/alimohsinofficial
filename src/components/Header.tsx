import { forwardRef } from 'react'
import { nav, navCta } from '../data/portfolio'
import { goTo } from '../lib/nav'
import { Wordmark } from './Ink'
import { ThemeToggle } from './ThemeToggle'

/**
 * Fixed across the page. At the top it is the design's navigation; once the
 * hero name has scrolled away, the small wordmark fades in on the left
 * (driven by --past-hero from the frame loop, no re-renders).
 * "Book a call" is the one red link and is always on screen, on phones too
 * (leads redesign, 2026-12-11).
 */
export const Header = forwardRef<HTMLElement>(function Header(_props, ref) {
  return (
    <header ref={ref} className="bar">
      <a
        className="bar__home"
        href="#top"
        aria-label="Ali Mohsin, back to the top"
        onClick={(e) => {
          e.preventDefault()
          goTo('top')
        }}
      >
        <Wordmark className="bar__mark" />
      </a>
      <nav className="bar__nav" aria-label="Sections">
        <ul className="bar__list">
          {nav.map((item) => (
            <li key={item.id} className={item.phone === false ? 'bar__item bar__item--wide' : 'bar__item'}>
              <a
                className="bar__link"
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault()
                  goTo(item.id)
                }}
              >
                {item.label}
              </a>
            </li>
          ))}
          <li className="bar__item">
            <a
              className="bar__link bar__link--red"
              href={`#${navCta.id}`}
              onClick={(e) => {
                e.preventDefault()
                goTo(navCta.id)
              }}
            >
              {navCta.label}
            </a>
          </li>
        </ul>
      </nav>
      <ThemeToggle />
    </header>
  )
})
