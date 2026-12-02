import { useState } from 'react'
import type { SectionId } from '../data/portfolio'
import { CategoryNavigation } from './CategoryNavigation'
import { IdentityHero } from './IdentityHero'
import { SectionOverlay } from './SectionOverlay'
import { SocialLinks } from './SocialLinks'

/**
 * "Tightrope" homepage: black ink on warm paper. The tightrope walker sits
 * bottom left, the name block on the right, framed by one dry-brush stroke.
 * Brand rules: Ali-Computer areas/content/brand/AESTHETIC.md.
 */
export function LandingPage() {
  const [active, setActive] = useState<SectionId | null>(null)

  return (
    <>
      {/* Fades away while a chapter is open, leaving only the paper */}
      <div className="page" data-dimmed={active !== null || undefined}>
        <img
          className="page__art"
          src="/images/brand/tightrope.png"
          alt=""
          aria-hidden="true"
          width={800}
          height={1040}
          decoding="async"
        />
        <img
          className="page__rule"
          src="/images/brand/ink-rule.png"
          alt=""
          aria-hidden="true"
          width={30}
          height={740}
          decoding="async"
        />
        <CategoryNavigation active={active} onSelect={setActive} />
        <main className="hero">
          <IdentityHero />
        </main>
        <div className="page__foot">
          <SocialLinks />
          <button
            type="button"
            className="cue"
            aria-haspopup="dialog"
            onClick={() => setActive('projects')}
          >
            Selected work
            <span className="cue__arrow" aria-hidden="true">
              ↓
            </span>
          </button>
        </div>
      </div>
      <SectionOverlay active={active} onClose={() => setActive(null)} />
    </>
  )
}
