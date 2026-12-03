import { about, identity } from '../data/portfolio'
import { InkImage, UrduName, Wordmark } from './Ink'

/**
 * The Cut nib design: the man sitting at the edge of the ink cliff, bottom
 * left; the name, the Urdu name and the tagline on the right, framed by one
 * dry-brush stroke. The water in front of him gets the first ink rings.
 */
export function Hero({ onSelectedWork }: { onSelectedWork: () => void }) {
  return (
    <section className="hero" id="top" aria-label="Introduction">
      <InkImage
        kind="ink"
        className="hero__cliff"
        src="/images/brand/cliff.png"
        alt="Ink drawing: a man sits in stillness at the edge of a cliff, a wave curling behind him."
        width={600}
        height={1240}
        eager
        options={{ immediate: true, duration: 2.6, delay: 0.1, seed: 0.37 }}
      />
      <span className="hero__rule" aria-hidden="true" />
      <div className="hero__block">
        <h1 className="hero__name">
          <span className="visually-hidden">{identity.name}</span>
          <Wordmark className="hero__wordmark" />
        </h1>
        <div className="hero__row">
          <UrduName className="hero__urdu" />
          <p className="hero__tagline">{identity.subtitle}</p>
        </div>
        <figure className="hero__photo" data-ink-hover>
          <InkImage
            {...about.studio}
            eager
            options={{ tone: 'color', immediate: true, delay: 1.6, duration: 2, seed: 0.58 }}
          />
        </figure>
      </div>
      <button type="button" className="cue hero__cue" onClick={onSelectedWork}>
        Selected work
        <span className="cue__arrow" aria-hidden="true">
          ↓
        </span>
      </button>
    </section>
  )
}
