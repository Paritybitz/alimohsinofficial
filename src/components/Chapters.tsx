import { socialLinks, socialOrder } from '../data/portfolio'
import { resolveHref, socialHref } from '../lib/links'
import { Booking } from './Booking'
import { InkImage } from './Ink'
import { MaybeLink } from './links'
import { SocialIcon } from './SocialIcons'

/* The page is for one visitor, a business owner (Ali, 2026-12-28). Very little text. */

const external = { target: '_blank', rel: 'noopener noreferrer' } as const

/* ── Contact ────────────────────────────────────────────── */

export function Contact({ onTop }: { onTop: () => void }) {
  const email = socialLinks.email.href
  return (
    <footer className="chapter contact" id="contact" aria-labelledby="contact-title">
      <div className="contact__main">
        <div className="contact__book" id="book">
          <Booking title="Book a call." titleId="contact-title" />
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
        <a className="link" href="/tools/">
          Free tools
        </a>
        <button type="button" className="link" onClick={onTop}>
          Top<span aria-hidden="true"> ↑</span>
        </button>
      </div>
    </footer>
  )
}
