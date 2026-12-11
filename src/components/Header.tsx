import { forwardRef } from 'react'
import { navRed, sectionOrder, sections, type SectionId } from '../data/portfolio'
import { Wordmark } from './Ink'
import { ThemeToggle } from './ThemeToggle'

interface HeaderProps {
  onNavigate: (id: SectionId | 'top') => void
}

/**
 * Fixed across the page. At the top it is exactly the design's navigation;
 * once the hero name has scrolled away, the small wordmark fades in on the
 * left (driven by --past-hero from the frame loop, no re-renders).
 */
export const Header = forwardRef<HTMLElement, HeaderProps>(function Header({ onNavigate }, ref) {
  return (
    <header ref={ref} className="bar">
      <a
        className="bar__home"
        href="#top"
        aria-label="Ali Mohsin, back to the top"
        onClick={(e) => {
          e.preventDefault()
          onNavigate('top')
        }}
      >
        <Wordmark className="bar__mark" />
      </a>
      <nav className="bar__nav" aria-label="Sections">
        <ul className="bar__list">
          {sectionOrder.map((id) => (
            <li key={id}>
              <a
                className={navRed.includes(id) ? 'bar__link bar__link--red' : 'bar__link'}
                href={`#${id}`}
                onClick={(e) => {
                  e.preventDefault()
                  onNavigate(id)
                }}
              >
                {sections[id].label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <ThemeToggle />
    </header>
  )
})
