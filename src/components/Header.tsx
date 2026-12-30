import { forwardRef, type MouseEvent } from 'react'
import { partnerLink, nav, navCta, toolsLink } from '../data/portfolio'
import { goTo } from '../lib/nav'
import { Wordmark } from './Ink'

/**
 * Fixed across the page. At the top it is the design's navigation; once the
 * hero name has scrolled away, the small wordmark fades in on the left
 * (driven by --past-hero from the frame loop, no re-renders).
 * "Book a call" is the one red link and is always on screen, on phones too
 * (leads redesign, 2026-12-11).
 */
export const Header = forwardRef<HTMLElement, { away?: boolean }>(function Header({ away = false }, ref) {
  // On another page (away) the links go back to the front page.
  const link = (id: string) =>
    away
      ? { href: id === 'top' ? '/' : `/#${id}` }
      : {
          href: `#${id}`,
          onClick: (e: MouseEvent) => {
            e.preventDefault()
            goTo(id)
          },
        }
  return (
    <header ref={ref} className="bar" data-past={away ? '' : undefined} data-away={away ? '' : undefined}>
      <a
        className="bar__home"
        {...link('top')}
        aria-label="Ali Mohsin, back to the top"
      >
        <Wordmark className="bar__mark" />
      </a>
      <nav className="bar__nav" aria-label="Sections">
        <ul className="bar__list">
          {nav.map((item) => (
            <li key={item.id} className="bar__item">
              <a
                className="bar__link"
                {...link(item.id)}
              >
                {item.label}
              </a>
            </li>
          ))}
          <li className="bar__item">
            <a className="bar__link bar__link--quiet" href={partnerLink.href}>
              {partnerLink.label}
            </a>
          </li>
          <li className="bar__item">
            <a className="bar__link bar__link--quiet" href={toolsLink.href} aria-current={away ? 'page' : undefined}>
              {toolsLink.label}
            </a>
          </li>
          <li className="bar__item">
            <a
              className="bar__link bar__link--red"
              {...link(navCta.id)}
            >
              {navCta.label}
            </a>
          </li>
        </ul>
      </nav>
    </header>
  )
})
