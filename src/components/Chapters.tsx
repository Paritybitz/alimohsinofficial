import { sections, socialLinks, socialOrder } from '../data/portfolio'
import { resolveHref, socialHref } from '../lib/links'
import { Booking } from './Booking'
import { InkImage } from './Ink'
import { MaybeLink } from './links'
import { SectionHead } from './SectionHead'
import { SocialIcon } from './SocialIcons'

/* The page is for one visitor, a business owner (Ali, 2026-12-28). Very little text. */

const external = { target: '_blank', rel: 'noopener noreferrer' } as const

/* ── Resources ──────────────────────────────────────────── */

/** Its own page (a dialog), so the front page stays about the owner's problem. */
export function Tools({ onBack }: { onBack: () => void }) {
  const { title } = sections.resources
  const items = sections.resources.items.filter((r) => r.links[0]?.href)
  // Rows of three, or of two when three would leave one tile alone.
  const columns = items.length === 2 || items.length === 4 ? 2 : 3
  return (
    <section className="toolspage__in" aria-labelledby="resources-title">
      <button type="button" className="link" onClick={onBack}>
        <span aria-hidden="true">← </span>Back
      </button>
      <h2 id="resources-title" className="toolspage__title">
        {title}
      </h2>
      <ul className={`tools tools--${columns}`}>
        {items.map((r) => (
          <li key={r.name} className="tool">
            <div className="tool__text">
              <p className="tool__kicker">{r.kicker}</p>
              <h3 className="tool__name">{r.name}</h3>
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
    </section>
  )
}

/* ── Contact ────────────────────────────────────────────── */

export function Contact({ onTop, onTools }: { onTop: () => void; onTools: () => void }) {
  const email = socialLinks.email.href
  return (
    <footer className="chapter contact" id="contact" aria-labelledby="contact-title">
      <SectionHead label="Contact" title="Book a call." titleId="contact-title" onField />
      <div className="contact__main">
        <div className="contact__book" id="book">
          <Booking />
        </div>
        <figure className="contact__photo" data-ink-hover>
          <InkImage
            src="/images/about/cafe-work.webp"
            alt="Ali typing on his laptop at a cafe table"
            width={540}
            height={785}
            options={{ tone: 'color' }}
          />
        </figure>
      </div>
      <div className="contact__text">
        <a className="contact__email" href={resolveHref('email', email)} {...external}>
          {email}
        </a>
        <ul className="social" aria-label="Elsewhere">
          {socialOrder.map((key) => (
            <li key={key}>
              <MaybeLink href={socialHref(key)} className="social__link" title={socialLinks[key].label}>
                <SocialIcon name={key} />
                <span className="social__label">{socialLinks[key].label}</span>
              </MaybeLink>
            </li>
          ))}
        </ul>
      </div>
      <div className="colophon">
        <p>© 2026 Ali Mohsin</p>
        <MaybeLink href={socialHref('instagram')} className="link">
          Brands: Instagram<span aria-hidden="true"> ↗</span>
        </MaybeLink>
        <button type="button" className="link" aria-haspopup="dialog" onClick={onTools}>
          Free tools
        </button>
        <button type="button" className="link" onClick={onTop}>
          Top<span aria-hidden="true"> ↑</span>
        </button>
      </div>
    </footer>
  )
}
