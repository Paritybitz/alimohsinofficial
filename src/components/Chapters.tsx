import { about, booking, sections, socialLinks, socialOrder, type BlogPost, type ContentVideo } from '../data/portfolio'
import { resolveHref, socialHref } from '../lib/links'
import { readingTime } from '../lib/reading'
import { Booking } from './Booking'
import { Cta, Jump } from './Cta'
import { InkImage } from './Ink'
import { MaybeLink } from './links'
import { SectionHead } from './SectionHead'
import { SocialIcon } from './SocialIcons'

const external = { target: '_blank', rel: 'noopener noreferrer' } as const

const formatDate = (value: string, month: 'long' | 'short' = 'short') =>
  new Intl.DateTimeFormat('en-US', { month, day: 'numeric', year: 'numeric' }).format(
    new Date(value.includes('T') ? value : `${value}T12:00:00`),
  )

/* ── 序 Services: what a business can hire Ali for ─────────── */

export function About() {
  return (
    <section className="chapter about" id="services" aria-labelledby="services-title">
      <SectionHead mark="序" markLabel="jo, prelude" label="Services" title="What I build for you." titleId="services-title" />
      <div className="about__grid">
        <figure className="about__portrait" data-ink-hover>
          <InkImage {...about.portrait} options={{ tone: 'color' }} />
        </figure>
        <div className="about__text">
          <p className="about__lead">
            <RedWord text={about.lead} word={about.redWord} />
          </p>
          <ol className="services">
            {about.services.map((sv, i) => (
              <li key={sv.title} className="service">
                <span className="service__index">{String(i + 1).padStart(2, '0')}</span>
                <div>
                  <h3 className="service__title">{sv.title}</h3>
                  <p className="service__text">{sv.text}</p>
                  <p className="service__proof">{sv.proof}</p>
                  <Jump to={sv.jump.to} className="service__jump">
                    {sv.jump.label}
                  </Jump>
                </div>
              </li>
            ))}
          </ol>
          <p className="about__facts">{about.facts}</p>
          <Next line="Have a job you want off your plate?" />
        </div>
      </div>
    </section>
  )
}

/** A call to action between sections: one line, then the red link. */
function Next({ line }: { line: string }) {
  return (
    <div className="next">
      <p className="next__line">{line}</p>
      <Cta>Book a free 15-minute call</Cta>
    </div>
  )
}

/** Paints one word (or phrase) of a line in the brand red. */
export function RedWord({ text, word }: { text: string; word?: string }) {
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
  const { title, intro, items } = sections.resources
  return (
    <section className="chapter resources" id="resources" aria-labelledby="resources-title">
      <SectionHead mark="資" markLabel="shi, resources" label="Resources" title={title} intro={intro} titleId="resources-title" />
      <ul className="tools">
        {items.map((r) => (
          <li key={r.name} className="tool">
            <div className="tool__text">
              <p className="tool__kicker">{r.kicker}</p>
              <h3 className="tool__name">{r.name}</h3>
              <p className="tool__line">
                <RedWord text={r.line} word={r.redWord} />
              </p>
              <p className="tool__body">{r.body}</p>
              <ul className="tool__points">
                {r.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
              <p className="tool__links">
                {r.links.map((l) => (
                  <a key={l.href} className="link" href={l.href} {...external}>
                    {l.label}
                    <span aria-hidden="true"> {l.icon}</span>
                  </a>
                ))}
              </p>
              <p className="tool__needs">{r.needs}</p>
            </div>
            <figure className="tool__media">
              <img src={r.image.src} alt={r.image.alt} width={r.image.width} height={r.image.height} loading="lazy" decoding="async" />
            </figure>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ── 一 Work ───────────────────────────────────────────────── */

export function Work() {
  const { title, intro, items } = sections.work
  return (
    <section className="chapter" id="work" aria-labelledby="work-title">
      <SectionHead mark="一" markLabel="ichi, one" label="Work" title={title} intro={intro} titleId="work-title" />
      <ol className="works">
        {items.map((p, i) => (
          <li key={p.name} className={`work ${i % 2 ? 'work--flip' : ''}`}>
            <div className="work__media" data-ink-hover>
              <InkImage {...p.image} className="work__image" options={{ tone: p.tone ?? 'wash' }} />
            </div>
            <div className="work__text">
              <p className="work__meta">
                <span className="work__index">{String(i + 1).padStart(2, '0')}</span>
                <span>{p.year}</span>
              </p>
              <h3 className="work__title">{p.name}</h3>
              <p className="work__line">{p.line}</p>
              <dl className="metrics">
                {p.metrics.map((m) => (
                  <div key={m.label} className="metric">
                    <dt>{m.label}</dt>
                    <dd>{m.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="work__foot">
                <span className="work__tags">{p.tags.join(' · ')}</span>
                {p.links.map((l) => (
                  <a key={l.href} className="link" href={l.href} {...external}>
                    {l.label}
                    <span aria-hidden="true"> ↗</span>
                  </a>
                ))}
              </p>
            </div>
          </li>
        ))}
      </ol>
      <p className="more">
        <MaybeLink href={socialHref('github')} className="link">
          More on GitHub<span aria-hidden="true"> ↗</span>
        </MaybeLink>
      </p>
      <Next line="Want something like this for your business?" />
    </section>
  )
}

/* ── 二 Content ────────────────────────────────────────────── */

export function Content({ onWatch }: { onWatch: (title: string, video: ContentVideo) => void }) {
  const { title, stats, reels, brands, asOf } = sections.content
  return (
    <section className="chapter" id="content" aria-labelledby="content-title">
      <SectionHead mark="二" markLabel="ni, two" label="Videos" title={title} titleId="content-title" />

      <dl className="stats">
        {stats.map((s) => (
          <div key={s.label} className="stats__item">
            <dt>{s.label}</dt>
            <dd>{s.value}</dd>
          </div>
        ))}
      </dl>

      <ul className="reels">
        {reels.map((r) => (
          <li key={r.href} className="reel">
            <a className="reel__link" href={r.href} {...external} data-ink-hover>
              <span className="reel__frame">
                <InkImage src={r.cover} alt="" width={562} height={1000} className="reel__cover" options={{ tone: 'color' }} />
              </span>
              <span className="reel__title">{r.title}</span>
              <span className="reel__meta">{r.views} views</span>
              <span className="visually-hidden"> (opens Instagram)</span>
            </a>
          </li>
        ))}
      </ul>

      <div className="brands">
        <p className="brands__label">Creator for</p>
        <ul className="brands__list">
          {brands.map((b) => (
            <li key={b.name} className="brand">
              <span className="brand__logo" aria-hidden="true">
                <img src={b.logo} alt="" loading="lazy" />
              </span>
              <a className="brand__name" href={b.href} {...external}>
                {b.name}
              </a>
              <span className="brand__role">{b.role}</span>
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
      </div>
      <p className="stats__note">Numbers as of {formatDate(asOf, 'long')}.</p>
      <Next line="Need a video that shows your product working?" />
    </section>
  )
}

/* ── 三 Career ─────────────────────────────────────────────── */

export function Career() {
  const { title, roles, resume } = sections.career
  return (
    <section className="chapter" id="career" aria-labelledby="career-title">
      <SectionHead mark="三" markLabel="san, three" label="Career" title={title} titleId="career-title" />
      <ol className="roles">
        {roles.map((r) => (
          <li key={r.title + r.organisation} className={`role ${r.upcoming ? 'role--next' : ''}`}>
            <span className="role__period">{r.period}</span>
            <span className="role__main">
              <span className="role__org">{r.organisation}</span>
              <span className="role__title">
                {r.title}
                {r.upcoming && <span className="role__badge">Next</span>}
              </span>
            </span>
            {r.note && <span className="role__note">{r.note}</span>}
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

/* ── Writing: a short list in the footer (moved there 2026-12-11) ── */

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
            <span className="notes__meta">
              {formatDate(post.date)} · {readingTime(post.body)}
            </span>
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
      <SectionHead mark="結" markLabel="musubi, the knot at the end" label="Contact" title="Let’s work together." titleId="contact-title" />
      <div className="contact__main">
        <div className="contact__book" id="book">
          <Booking />
        </div>
        <div className="contact__side">
          <div className="call">
            <p className="call__label">On the call</p>
            <ol className="call__steps">
              {booking.steps.map((st) => (
                <li key={st}>{st}</li>
              ))}
            </ol>
          </div>
          <figure className="contact__photo" data-ink-hover>
            <InkImage
              src="/images/about/bridge.webp"
              alt="Ali walking across the Brooklyn Bridge at night"
              width={1050}
              height={1400}
              options={{ tone: 'color' }}
            />
          </figure>
        </div>
      </div>
      {/* Email and accounts, smaller, under the calendar (Ali, 2026-12-05). */}
      <div className="contact__text">
        <p className="contact__line">Rather write? An AI tool, an app, or a video for your product.</p>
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
        <p>© 2026 Ali Mohsin. Ink on paper, drawn live in WebGL.</p>
        <button type="button" className="link" onClick={onTop}>
          Back to the top<span aria-hidden="true"> ↑</span>
        </button>
      </div>
    </footer>
  )
}
