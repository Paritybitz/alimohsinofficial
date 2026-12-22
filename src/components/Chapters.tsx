import { about, sections, socialLinks, socialOrder, type BlogPost, type ContentVideo } from '../data/portfolio'
import { composeHref, resolveHref, socialHref } from '../lib/links'
import { Booking } from './Booking'
import { CareerLogo } from './CareerLogo'
import { InkImage, InkVideo } from './Ink'
import { MaybeLink } from './links'
import { SectionHead } from './SectionHead'
import { SocialIcon } from './SocialIcons'

/*
 * Ali, 2026-12-11: "Too much text." Below About (kept as on main), each
 * block is a name, a number at most, and the pictures. No booking links in
 * the middle of the page: only the landing screen, the header and Contact.
 */

const external = { target: '_blank', rel: 'noopener noreferrer' } as const

/* ── 序 About ──────────────────────────────────────────────── */

export function About() {
  return (
    <section className="chapter about" id="about" aria-labelledby="about-title">
      <SectionHead mark="序" markLabel="jo, prelude" label="About" title="What I do." titleId="about-title" />
      <div className="about__grid">
        <figure className="about__portrait" data-ink-hover>
          <InkImage {...about.portrait} options={{ tone: 'color' }} />
        </figure>
        <div className="about__text">
          <p className="about__lead">
            <RedWord text={about.lead} word={about.redWord} />
          </p>
          <ul className="pillars">
            {about.pillars.map((p) => (
              <li key={p.title} className="pillar">
                <h3 className="pillar__title">{p.title}</h3>
                <p className="pillar__text">{p.text}</p>
              </li>
            ))}
          </ul>
          <p className="about__facts">{about.facts}</p>
        </div>
      </div>
    </section>
  )
}

/** Paints one word (or phrase) of a line in the brand red. */
function RedWord({ text, word }: { text: string; word?: string }) {
  const at = word ? text.indexOf(word) : -1
  if (!word || at < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, at)}
      <span className="about__red">{word}</span>
      {text.slice(at + word.length)}
    </>
  )
}

/* ── 資 Resources ──────────────────────────────────────────── */

export function Resources() {
  const { title } = sections.resources
  const items = sections.resources.items.filter((r) => r.links[0]?.href)
  // Rows of three, or of two when three would leave one tile alone.
  const columns = items.length === 2 || items.length === 4 ? 2 : 3
  return (
    <section className="chapter resources" id="resources" aria-labelledby="resources-title">
      <SectionHead mark="資" markLabel="shi, resources" label="Resources" title={title} titleId="resources-title" />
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

/* ── 一 Content ──────────────────────────────────────────────── */

export function Content({ onWatch }: { onWatch: (title: string, video: ContentVideo) => void }) {
  const { title, reels, brands, stats, partner } = sections.content
  return (
    <section className="chapter" id="content" aria-labelledby="content-title">
      <SectionHead mark="一" markLabel="ichi, one" label="Content" title={title} titleId="content-title" />

      {/* The numbers a brand manager looks for, in one line. */}
      <p className="content__stats">
        {stats.map((st) => (
          <span key={st.label}>
            <strong>{st.value}</strong> {st.label}
          </span>
        ))}
      </p>

      <ul className="reels reels--first">
        {reels.map((r) => (
          <li key={r.href} className="reel">
            <a className="reel__link" href={r.href} {...external} data-ink-hover>
              <span className="reel__frame">
                {r.loop ? (
                  <InkVideo src={r.loop} poster={r.cover} alt="" width={562} height={1000} className="reel__cover" options={{ tone: 'color' }} />
                ) : (
                  <InkImage src={r.cover} alt="" width={562} height={1000} className="reel__cover" options={{ tone: 'color' }} />
                )}
              </span>
              <span className="reel__meta">{r.views} views</span>
              <span className="visually-hidden"> {r.title} (opens Instagram)</span>
            </a>
          </li>
        ))}
      </ul>

      {/* Brands, then their videos. No role labels, no date line (Ali, 2026-12-11). */}
      <div className="brands">
        <ul className="brands__list">
          {brands.map((b) => (
            <li key={b.name} className="brand">
              <span className="brand__logo" aria-hidden="true">
                <img src={b.logo} alt="" loading="lazy" />
              </span>
              <a className="brand__name" href={b.href} {...external}>
                {b.name}
              </a>
              {b.videos?.map((v, i) => (
                <button
                  key={v.src}
                  type="button"
                  className="link brand__watch"
                  aria-haspopup="dialog"
                  onClick={() => onWatch(b.name, v)}
                >
                  Watch {b.videos && b.videos.length > 1 ? i + 1 : ''}
                  <span aria-hidden="true"> ▸</span>
                </button>
              ))}
            </li>
          ))}
        </ul>
        <a
          className="link brands__partner"
          href={composeHref(partner.subject, 'Hi Ali,\n\nBrand:\nWhat we have in mind:\n')}
          {...external}
        >
          {partner.label}
          <span aria-hidden="true"> →</span>
        </a>
      </div>
    </section>
  )
}

/* ── 二 Career: names and years only ───────────────────────── */

export function Career() {
  const { title, roles, resume } = sections.career
  return (
    <section className="chapter" id="career" aria-labelledby="career-title">
      <SectionHead mark="二" markLabel="ni, two" label="Career" title={title} titleId="career-title" />
      <ol className="roles roles--short">
        {roles.map((r) => (
          <li key={r.title + r.organisation} className={`role ${r.upcoming ? 'role--next' : ''}`}>
            <span className="role__period">{r.period}</span>
            <span className="role__mark">{r.logo && <CareerLogo logo={r.logo} name={r.organisation} />}</span>
            <span className="role__org">{r.organisation}</span>
          </li>
        ))}
      </ol>
      <p className="career__links">
        <a className="link" href={resume.src} target="_blank" rel="noopener">
          Résumé<span aria-hidden="true"> ↗</span>
        </a>
        <MaybeLink href={socialHref('linkedin')} className="link">
          LinkedIn<span aria-hidden="true"> ↗</span>
        </MaybeLink>
      </p>
    </section>
  )
}

/* ── Writing: post titles in the footer ────────────────────── */

const toDate = (value: string) => new Date(value.includes('T') ? value : `${value}T12:00:00`)

function Writing({ onRead }: { onRead: (post: BlogPost) => void }) {
  const { title, posts } = sections.blog
  const sorted = [...posts].sort((a, b) => toDate(b.date).getTime() - toDate(a.date).getTime())
  if (sorted.length === 0) return null
  return (
    <div className="notes" id="blog">
      <p className="notes__label">{title}</p>
      <ul className="notes__list">
        {sorted.map((post) => (
          <li key={post.title}>
            <button type="button" className="notes__open" aria-haspopup="dialog" onClick={() => onRead(post)}>
              {post.title}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ── 結 Contact ────────────────────────────────────────────── */

export function Contact({ onTop, onRead }: { onTop: () => void; onRead: (post: BlogPost) => void }) {
  const email = socialLinks.email.href
  return (
    <footer className="chapter contact" id="contact" aria-labelledby="contact-title">
      <SectionHead mark="結" markLabel="musubi, the knot at the end" label="Contact" title="Book a call." titleId="contact-title" />
      <div className="contact__main">
        <div className="contact__book" id="book">
          <Booking />
        </div>
        <figure className="contact__photo" data-ink-hover>
          <InkImage
            src="/images/about/cafe-work.webp"
            alt="Ali typing on his laptop at a cafe table"
            width={480}
            height={640}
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
      <Writing onRead={onRead} />
      <div className="colophon">
        <p>© 2026 Ali Mohsin</p>
        <button type="button" className="link" onClick={onTop}>
          Top<span aria-hidden="true"> ↑</span>
        </button>
      </div>
    </footer>
  )
}
