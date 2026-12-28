import { useState, type CSSProperties, type PointerEvent } from 'react'
import { identity, socialLinks, socialOrder } from '../data/portfolio'
import { getEngine } from '../gl/store'
import { socialHref } from '../lib/links'
import { MaybeLink } from './links'
import { SocialIcon } from './SocialIcons'
import { InkImage } from './Ink'
import { LiveSignature } from './LiveSignature'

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

export function Hero({ onSelectedWork }: { onSelectedWork: () => void }) {
  // The scene draws the cliff itself (gl/scene.ts); then the picture is only for screen readers.
  const [placed, setPlaced] = useState(false)
  return (
    <section className="hero" id="top" aria-label="Introduction">
      <InkImage
        kind="ink"
        className={placed ? 'hero__cliff hero__cliff--drawn' : 'hero__cliff'}
        src="/images/brand/cliff.png"
        alt="Ink drawing: a man sits in stillness at the edge of a cliff, a wave curling behind him."
        width={600}
        height={1240}
        eager
        options={{ immediate: true, duration: 2.6, delay: 0.1, seed: 0.37 }}
      />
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
        <LiveSignature onPlace={setPlaced} />
      </h1>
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
      <button type="button" className="cue hero__cue" onClick={onSelectedWork}>
        About
        <span className="cue__arrow" aria-hidden="true">
          ↓
        </span>
      </button>
    </section>
  )
}
