import { identity } from '../data/portfolio'

/**
 * The name block: "Ali Mohsin" in the display serif, the Urdu name as ink
 * calligraphy under it, and the one-line tagline on the right.
 */
export function IdentityHero() {
  return (
    <header className="identity">
      <h1 className="identity__name">{identity.name}</h1>
      <div className="identity__row">
        <img
          className="identity__native"
          src="/images/brand/name-urdu.png"
          alt={identity.nativeName}
          lang="ur"
          width={278}
          height={157}
          decoding="async"
        />
        <p className="identity__subtitle">{identity.subtitle}</p>
      </div>
    </header>
  )
}
