import { useEffect, useRef } from 'react'
import { sections } from '../data/portfolio'
import { Header } from './Header'

const external = { target: '_blank', rel: 'noopener noreferrer' } as const

/**
 * alimohsin.com/tools: every free tool, on its own page so the front page
 * stays about the owner's problem (Ali, 2026-12-28: "keep it discreet").
 * A new tool = one entry in sections.resources.items.
 */
export function ToolsPage() {
  const bar = useRef<HTMLElement>(null)
  const { title } = sections.resources
  const items = sections.resources.items.filter((r) => r.links[0]?.href)
  // Rows of three, or of two when three would leave one tile alone.
  const columns = items.length === 2 || items.length === 4 ? 2 : 3
  useEffect(() => {
    const onScroll = () => bar.current?.toggleAttribute('data-scrolled', window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <Header ref={bar} away />
      <main className="toolspage">
        <h1 className="toolspage__title">{title}</h1>
        <ul className={`tools tools--${columns}`}>
          {items.map((r) => (
            <li key={r.name} className="tool">
              <div className="tool__text">
                <p className="tool__kicker">{r.kicker}</p>
                <h2 className="tool__name">{r.name}</h2>
                <p className="tool__links">
                  {r.links.map((l) => (
                    <a key={l.href} className="link" href={l.href} {...external}>
                      {l.label}
                      <span aria-hidden="true"> {l.icon}</span>
                    </a>
                  ))}
                </p>
                {r.needs && <p className="tool__needs">{r.needs}</p>}
              </div>
              <figure className={`tool__media ${r.tone === 'wash' ? 'tool__media--wash' : ''}`}>
                <img src={r.image.src} alt={r.image.alt} width={r.image.width} height={r.image.height} loading="lazy" decoding="async" />
              </figure>
            </li>
          ))}
        </ul>
      </main>
      <footer className="toolspage__foot">
        <div className="colophon">
          <p>© 2026 Ali Mohsin</p>
          <a className="link" href="/">
            alimohsin.com
          </a>
        </div>
      </footer>
    </>
  )
}
