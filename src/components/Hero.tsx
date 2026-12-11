import type { CSSProperties, PointerEvent } from 'react'
import { about, identity, offer, socialLinks, socialOrder } from '../data/portfolio'
import { getEngine } from '../gl/store'
import { resolveHref, socialHref } from '../lib/links'
import { MaybeLink } from './links'
import { SocialIcon } from './SocialIcons'
import { RedWord } from './Chapters'
import { Cta } from './Cta'
import { goTo } from '../lib/nav'
import { InkImage, InkVideo, UrduName, Wordmark } from './Ink'

/**
 * The Cut nib design: the man sitting at the edge of the ink cliff, bottom
 * left; the name, the Urdu name and the tagline on the right, framed by one
 * dry-brush stroke. The water in front of him gets the first ink rings.
 */
/**
 * The water answers the stones (Ali, 2026-12-05: "use WebGL"). Touch one and
 * a ring of ink falls under it, then the water turns around it like a small
 * whirlpool and twists the ring into a spiral. Neighbours turn opposite ways.
 * A press drops a bigger bloom.
 */
function stir(e: PointerEvent<HTMLElement>, i: number) {
  const engine = getEngine()
  if (!engine) return
  const r = e.currentTarget.getBoundingClientRect()
  const x = r.left + r.width / 2
  const y = r.top + r.height / 2
  engine.drop(x, y, { count: 4, radius: 0.011, ink: 0.55, interval: 0.12 })
  engine.swirl(x, y, { radius: r.width * 0.62, strength: 7, duration: 1.6, dir: i % 2 ? -1 : 1 })
}

function bloom(e: PointerEvent<HTMLElement>, i: number) {
  const engine = getEngine()
  if (!engine) return
  const r = e.currentTarget.getBoundingClientRect()
  const x = r.left + r.width / 2
  const y = r.top + r.height / 2
  engine.drop(x, y, { count: 7, radius: 0.02, ink: 0.85, interval: 0.08 })
  engine.swirl(x, y, { radius: r.width * 0.9, strength: 11, duration: 2.2, dir: i % 2 ? -1 : 1 })
}

export function Hero() {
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
        {/* The offer: what a business gets, one way to act on it, and the
            numbers that make it believable (leads redesign, 2026-12-11). */}
        <div className="offer">
          <p className="offer__headline">
            <RedWord text={offer.headline} word={offer.redWord} />
          </p>
          <p className="offer__line">{offer.line}</p>
          <p className="offer__act">
            <Cta>{offer.cta}</Cta>
            <a className="offer__alt" href={resolveHref('email', socialLinks.email.href)} target="_blank" rel="noopener noreferrer">
              {offer.ctaAlt}
            </a>
          </p>
          <ul className="offer__proof" aria-label="Proof">
            {offer.proof.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      </div>
      {/* Every account as a small ink mark under the name, its bottom level with
          the bottom of the studio video (Ali, 2026-12-05: "not like buttons,
          part of the landing page"). No box: the icons are drawn in the same
          ink as the name, with rough brush edges (#inkline), and written in
          one by one. Touching one stirs the water under it (WebGL). */}
      <svg className="ink-defs" width="0" height="0" aria-hidden="true" focusable="false">
        <filter id="inkline" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="4" result="edge" />
          <feDisplacementMap in="SourceGraphic" in2="edge" scale="1.4" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <ul className="marks" aria-label="Find me on">
        {socialOrder.map((key, i) => (
          <li
            key={key}
            className="mark"
            style={{ '--i': i } as CSSProperties}
            onPointerEnter={(e) => e.pointerType === 'mouse' && stir(e, i)}
            onPointerDown={(e) => bloom(e, i)}
          >
            <MaybeLink href={socialHref(key)} className="mark__link" ariaLabel={socialLinks[key].label}>
              <SocialIcon name={key} />
            </MaybeLink>
          </li>
        ))}
      </ul>
      <a
        className="cue hero__cue"
        href="#services"
        onClick={(e) => {
          e.preventDefault()
          goTo('services')
        }}
      >
        What I build
        <span className="cue__arrow" aria-hidden="true">
          ↓
        </span>
      </a>
    </section>
  )
}
