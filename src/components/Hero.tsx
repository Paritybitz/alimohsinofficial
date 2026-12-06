import { about, identity, socialLinks, socialOrder } from '../data/portfolio'
import { socialHref } from '../lib/links'
import { MaybeLink } from './links'
import { SocialIcon } from './SocialIcons'
import { InkImage, InkVideo, UrduName, Wordmark } from './Ink'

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
      <figure className="hero__photo" data-ink-hover>
        <InkVideo
          src="/videos/studio-loop.mp4"
          poster={about.studio.src}
          alt={about.studio.alt}
          width={720}
          height={960}
          options={{ tone: 'color', immediate: true, delay: 1.6, duration: 2, seed: 0.58 }}
        />
      </figure>

      <div className="hero__block">
        <h1 className="hero__name">
          <span className="visually-hidden">{identity.name}</span>
          <Wordmark className="hero__wordmark" />
        </h1>
        <div className="hero__row">
          <UrduName className="hero__urdu" />
          <p className="hero__tagline">{identity.subtitle}</p>
        </div>
        {/* Every account, right under the name (Ali's sketch, 2026-12-05). */}
        <ul className="hero__social" aria-label="Find me on">
          {socialOrder.map((key) => (
            <li key={key}>
              <MaybeLink href={socialHref(key)} className="hero__social-link" title={socialLinks[key].label}>
                <SocialIcon name={key} />
                <span className="hero__social-label">{socialLinks[key].label}</span>
              </MaybeLink>
            </li>
          ))}
        </ul>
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
