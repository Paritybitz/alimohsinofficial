import { identity } from '../data/portfolio'
import { goTo } from '../lib/nav'
import { LiveSignature } from './LiveSignature'

/** Pinned while the scroll flies through the name (Site.tsx moves .hero__stage). */
export function Hero() {
  return (
    <section className="hero" id="top" aria-label="Introduction">
      <div className="hero__stage">
      {/* A caption, like the label beside a work in a museum: a fact, not a pitch. */}
      <p className="hero__caption">
        {identity.role}
        <br />
        {identity.place}
      </p>
      <h1 className="hero__title">
        <span className="visually-hidden">
          {identity.name} <span lang="ur">علی</span>
        </span>
        <LiveSignature />
      </h1>
      <div className="hero__offer">
        <p>{identity.line}</p>
        <button type="button" className="hero__go" onClick={() => goTo('book')}>
          Book 15 minutes, free
        </button>
      </div>
      </div>
    </section>
  )
}
