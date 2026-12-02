import { about, sections, socialLinks, type BlogPost, type ContentVideo, type SocialKey } from '../data/portfolio'
import { resolveHref, socialHref } from '../lib/links'
import { readingTime } from '../lib/reading'
import { InkEnso, InkImage } from './Ink'
import { MaybeLink } from './links'
import { SectionHead } from './SectionHead'
import { SocialIcon } from './SocialIcons'

const external = { target: '_blank', rel: 'noopener noreferrer' } as const

const formatDate = (value: string, month: 'long' | 'short' = 'short') =>
  new Intl.DateTimeFormat('en-US', { month, day: 'numeric', year: 'numeric' }).format(
    new Date(value.includes('T') ? value : `${value}T12:00:00`),
  )

/* ── 序 About ──────────────────────────────────────────────── */

export function About() {
  return (
    <section className="chapter about" id="about" aria-labelledby="about-title">
      <SectionHead mark="序" markLabel="jo, prelude" label="About" title="Hello." titleId="about-title" />
      <div className="about__grid">
        <figure className="about__portrait" data-ink-hover>
          <InkImage {...about.portrait} />
        </figure>
        <div className="about__text">
          <p className="about__lead">{about.lead}</p>
          {about.body.map((p, i) => (
            <p key={i} className="about__body">
              {p}
            </p>
          ))}
          <dl className="facts">
            {about.facts.map((f) => (
              <div key={f.label} className="facts__row">
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}

/* ── 一 Work ───────────────────────────────────────────────── */

export function Work() {
  const { title, intro, items, earlier } = sections.work
  return (
    <section className="chapter" id="work" aria-labelledby="work-title">
      <SectionHead mark="一" markLabel="ichi, one" label="Projects" title={title} intro={intro} titleId="work-title" />
      <ol className="works">
        {items.map((p, i) => (
          <li key={p.name} className={`work ${i % 2 ? 'work--flip' : ''}`}>
            <div className="work__media" data-ink-hover>
              {p.image ? (
                <InkImage {...p.image} className="work__image" />
              ) : (
                <InkEnso seed={0.13 + i * 0.29} className="work__enso" label={`Ink circle for ${p.name}`} />
              )}
            </div>
            <div className="work__text">
              <p className="work__meta">
                <span className="work__index">{String(i + 1).padStart(2, '0')}</span>
                <span>{p.year}</span>
                <span>{p.role}</span>
              </p>
              <h3 className="work__title">{p.name}</h3>
              <p className="work__summary">{p.summary}</p>
              {p.story && <p className="work__story">{p.story}</p>}
              <ul className="work__points">
                {p.points.map((pt, k) => (
                  <li key={k}>{pt}</li>
                ))}
              </ul>
              <p className="work__tags">{p.tags.join(' · ')}</p>
              {p.links.length > 0 && (
                <p className="work__links">
                  {p.links.map((l) => (
                    <a key={l.href} className="link" href={l.href} {...external}>
                      {l.label}
                      <span aria-hidden="true"> ↗</span>
                    </a>
                  ))}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
      <div className="earlier">
        <h3 className="earlier__title">Earlier, on GitHub</h3>
        <ul className="earlier__list">
          {earlier.map((e) => (
            <li key={e.name}>
              <a className="earlier__link" href={e.href} {...external}>
                <span className="earlier__name">{e.name}</span>
                <span className="earlier__note">{e.note}</span>
                <span className="earlier__arrow" aria-hidden="true">
                  ↗
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ── 二 Content ────────────────────────────────────────────── */

export function Content({ onWatch }: { onWatch: (title: string, video: ContentVideo) => void }) {
  const { title, intro, stats, reels, brands, asOf } = sections.content
  return (
    <section className="chapter" id="content" aria-labelledby="content-title">
      <SectionHead mark="二" markLabel="ni, two" label="Content" title={title} intro={intro} titleId="content-title" />

      <dl className="stats">
        {stats.map((s) => (
          <div key={s.label} className="stats__item">
            <dt>{s.label}</dt>
            <dd>{s.value}</dd>
          </div>
        ))}
      </dl>
      <p className="stats__note">As of {formatDate(asOf, 'long')}.</p>

      <ul className="reels">
        {reels.map((r) => (
          <li key={r.href} className="reel">
            <a className="reel__link" href={r.href} {...external} data-ink-hover>
              <span className="reel__frame">
                <InkImage src={r.cover} alt="" width={562} height={1000} className="reel__cover" />
              </span>
              <span className="reel__title">{r.title}</span>
              <span className="reel__meta">
                {r.views} views · {formatDate(r.date)}
                {r.partner && <> · with {r.partner}</>}
              </span>
              <span className="visually-hidden"> (opens Instagram)</span>
            </a>
          </li>
        ))}
      </ul>

      <h3 className="brands__title">Brands I make videos for</h3>
      <ul className="brands">
        {brands.map((b) => (
          <li key={b.name} className="brand">
            <span className="brand__logo" aria-hidden="true">
              <img src={b.logo} alt="" loading="lazy" />
            </span>
            <div className="brand__text">
              <p className="brand__name">
                <a className="link" href={b.href} {...external}>
                  {b.name}
                </a>
                <span className="brand__role">{b.role}</span>
              </p>
              <p className="brand__desc">{b.description}</p>
              {b.videos && (
                <div className="brand__videos">
                  {b.videos.map((v, i) => (
                    <button
                      key={v.src}
                      type="button"
                      className="brand__watch"
                      aria-haspopup="dialog"
                      onClick={() => onWatch(b.name, v)}
                    >
                      <img src={v.poster} alt="" loading="lazy" />
                      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                        <path d="M9 6.5v11l9-5.5z" />
                      </svg>
                      <span className="visually-hidden">
                        Watch video {i + 1} for {b.name}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ── 三 Career ─────────────────────────────────────────────── */

export function Career() {
  const { title, intro, roles, education, resume } = sections.career
  return (
    <section className="chapter" id="career" aria-labelledby="career-title">
      <SectionHead mark="三" markLabel="san, three" label="Career" title={title} intro={intro} titleId="career-title" />
      <ol className="roles">
        {roles.map((r) => (
          <li key={r.title + r.organisation} className={`role ${r.upcoming ? 'role--next' : ''}`}>
            <p className="role__period">
              {r.upcoming && <span className="role__badge">Next</span>}
              {r.period}
            </p>
            <div className="role__body">
              <h3 className="role__title">{r.title}</h3>
              <p className="role__org">{r.organisation}</p>
              {r.points.length > 0 && (
                <ul className="role__points">
                  {r.points.map((pt, k) => (
                    <li key={k}>{pt}</li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        ))}
        <li className="role">
          <p className="role__period">{education.period}</p>
          <div className="role__body">
            <h3 className="role__title">{education.school}</h3>
            <p className="role__org">{education.degree}</p>
            <ul className="role__points">
              <li>{education.note}</li>
            </ul>
          </div>
        </li>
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

/* ── 四 Writing ────────────────────────────────────────────── */

const toDate = (value: string) => new Date(value.includes('T') ? value : `${value}T12:00:00`)

export function Writing({ onRead }: { onRead: (post: BlogPost) => void }) {
  const { title, intro, posts } = sections.blog
  const sorted = [...posts].sort((a, b) => toDate(b.date).getTime() - toDate(a.date).getTime())
  return (
    <section className="chapter" id="blog" aria-labelledby="blog-title">
      <SectionHead mark="四" markLabel="yon, four" label="Blog" title={title} intro={intro} titleId="blog-title" />
      {sorted.length === 0 ? (
        <p className="posts__empty">The first post is on its way.</p>
      ) : (
        <ul className="posts">
          {sorted.map((post) => (
            <li key={post.title} className="post-row">
              <time className="post-row__date" dateTime={post.date}>
                {formatDate(post.date)}
              </time>
              <div>
                <h3 className="post-row__title">
                  <button type="button" className="post-row__open" aria-haspopup="dialog" onClick={() => onRead(post)}>
                    {post.title}
                  </button>
                </h3>
                <p className="post-row__summary">{post.summary}</p>
                <p className="post-row__meta">{readingTime(post.body)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/* ── 結 Contact ────────────────────────────────────────────── */

const ORDER: SocialKey[] = ['linkedin', 'github', 'instagram', 'tiktok', 'email']

export function Contact({ onTop }: { onTop: () => void }) {
  const email = socialLinks.email.href
  return (
    <footer className="chapter contact" id="contact" aria-labelledby="contact-title">
      <SectionHead mark="結" markLabel="musubi, the knot at the end" label="Contact" title="Say hello." titleId="contact-title" />
      <div className="contact__main">
        <InkEnso seed={0.71} className="contact__enso" label="An ink circle" />
        <p className="contact__line">
          For work, collaborations or a video:
          <br />
          <a className="contact__email" href={resolveHref('email', email)} {...external}>
            {email}
          </a>
        </p>
        <ul className="social" aria-label="Elsewhere">
          {ORDER.map((key) => (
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
        <p>© 2026 Ali Mohsin. Ink on paper, drawn live in WebGL.</p>
        <button type="button" className="link" onClick={onTop}>
          Back to the top<span aria-hidden="true"> ↑</span>
        </button>
      </div>
    </footer>
  )
}
