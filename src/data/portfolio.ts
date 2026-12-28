/**
 * ─────────────────────────────────────────────────────────────
 *  PORTFOLIO CONTENT. The only file you need to edit.
 * ─────────────────────────────────────────────────────────────
 *
 *  Rule (Ali, 2026-12-02): keep it short. Write from a business view:
 *  what Ali delivers, with a number where there is one. No deep detail.
 *
 *  • Images go in /public/images/... and are referenced as '/images/...'.
 *  • A link left as '' renders as plain text.
 *  • Blog posts live in `sections.blog.posts` (the /blog-post skill
 *    writes them there).
 */

export interface ExternalLink {
  label: string
  /** Leave empty until you have the real URL. */
  href: string
}

export interface Media {
  src: string
  alt: string
  width: number
  height: number
}

export interface Metric {
  value: string
  label: string
}

export interface Project {
  name: string
  year: string
  /** One line: the value, not the method. */
  line: string
  /** Two or three, each a number and a few words. */
  metrics: Metric[]
  tags: string[]
  links: ExternalLink[]
  image: Media
  /** 'color' for photos of people; 'wash' prints it in ink until hover. */
  tone?: 'wash' | 'color'
}

/** One tile in Resources. */
export interface Tool {
  name: string
  kicker: string
  line?: string
  redWord?: string
  body?: string
  points?: string[]
  needs?: string
  /** The first link is the red one. */
  links: (ExternalLink & { icon: string })[]
  image: Media
  /** 'wash' prints a colourful picture in ink until hover. */
  tone?: 'wash'
}

export interface Reel {
  title: string
  views: string
  cover: string
  href: string
  /** Silent loop that plays in the tile, like the landing video (Ali, 2026-12-11). */
  loop?: string
}

export interface ContentVideo {
  /** Video file in /public/videos/, e.g. '/videos/polar.mp4'. */
  src: string
  poster: string
  instagram?: string
}

export interface Brand {
  name: string
  role: string
  href: string
  logo: string
  videos?: ContentVideo[]
}

export interface CareerRole {
  period: string
  title: string
  organisation: string
  /** One line of outcome, optional. */
  note?: string
  upcoming?: boolean
  /**
   * The small mark beside the entry (Ali, 2026-12-11: "add icons for each of
   * the companies"). 'deloitte' = the real Deloitte logo (inline SVG);
   * `mask` = a logo from the official site drawn in ink (both themes), `ink` keeps a brand color in it;
   * `src` = a picture; `initials` = a ring with letters, used where the
   * official mark is restricted or the official site could not be confirmed.
   */
  logo?: { deloitte: true } | { mask: string; aspect: number; ink?: string } | { src: string } | { initials: string }
}

export interface BlogPost {
  title: string
  /**
   * When it was published. ISO date and time with the UTC offset,
   * e.g. '2026-11-12T14:30:00-05:00'. A plain date ('2026-11-12') also
   * works; the time is then not shown. Newest posts are shown first.
   */
  date: string
  /** One line shown in the list, before the post is opened. */
  summary: string
  /** The post itself: one string per paragraph. Reading time is counted from this. */
  body: string[]
  placeholder?: boolean
}

/* ── Identity ──────────────────────────────────────────────── */

export const identity = {
  name: 'Ali Mohsin',
  /** The same name in Urdu, drawn under the English name. */
  nativeName: 'علی محسن',
  /** Small caption on the first screen. Facts, no pitch line (Ali, 2026-12-28). */
  role: 'AI engineer',
  place: 'Washington, DC',
  /** Under the name: who it is for, and what they get (Ali, 2026-12-28: business owners). No "I", "me" or "my" anywhere on the site (Ali, same day). */
  line: 'Fix the busywork in your business.',
  /** The live name: 'pixels' (gl/pixels.ts), 'poster' (gl/poster.ts), 'solid' or 'metal' (gl/signature.ts). */
  signature: 'pixels',
  pageTitle: 'Ali Mohsin',
  metaDescription: 'Ali Mohsin fixes the busywork in your business with AI. Book a free 15-minute call.',
}

/* ── The story: how Ali works, from the owner's side (Ali, 2026-12-28) ── */

export const story = {
  steps: [
    { title: 'Start at your business.', line: 'Say, a coffee shop.' },
    { title: 'Find what eats your time.', line: 'Someone calls off. You text everyone.' },
    { title: 'Build the fix.', line: 'It asks your team and fills the shift.' },
    { title: 'Get your time back.', line: 'You get one text: covered.' },
  ],
  /** Honest label: an example, not a client. Do not remove it. */
  note: 'An example, not a client.',
  watch: 'Watch the demo',
  reel: 'https://www.instagram.com/reel/Dgi12D8KjKl/',
}

/* ── The offer (landing page) ──────────────────────────────── */

/**
 * Ali is the product (Ali, 2026-12-11: "frame me as a service. Don't tell me
 * the services I provide."). Under the name: "as a service.", then one call
 * to action. No list of what is offered, no "I", no sentences.
 */
export const offer = {
  headline: 'as a service.',
  /** The word set in the brand red. */
  redWord: 'service',
  cta: 'Book 15 minutes',
  /** Second, quieter way in. */
  ctaAlt: 'Email',
}

/* ── About (as on main; Ali, 2026-12-11: "Bring my hello section back") ── */

export const about = {
  portrait: { src: '/images/about/at-work.webp', alt: 'Ali building on his laptop at home at night, the city behind him', width: 1050, height: 1400 },
  /**
   * Ali, 2026-12-28: the pitch line and its three proof columns "look like ai".
   * His own words first ("just being able to help people build things with AI",
   * 2026-12-08), then two plain facts. No slogans, no columns of adjectives.
   */
  lead: 'Your problems, solved.',
  /** The words of the lead set in the accent color. */
  redWord: 'solved',
  body: 'A super engineer who works with businesses, finds where their lives can be simpler, and builds the thing that does it.',
  /** On the landing page, under the name (Ali's pick, 2026-12-02). */
  studio: { src: '/images/about/studio.webp', alt: 'Ali being filmed in the studio, cameras and monitors in front of him', width: 900, height: 1202 },
}

/* ── Social links ──────────────────────────────────────────── */

export const socialLinks = {
  linkedin: { label: 'LinkedIn', href: 'https://www.linkedin.com/in/alimohsin05/' },
  github: { label: 'GitHub', href: 'https://github.com/Paritybitz' },
  instagram: { label: 'Instagram', href: 'https://www.instagram.com/aali.motion/' },
  tiktok: { label: 'TikTok', href: 'https://www.tiktok.com/@aali.motion' },
  x: { label: 'X', href: 'https://x.com/aali_motion' },
  /** Use the plain address, e.g. 'hello@example.com'. */
  email: { label: 'Email', href: 'aliugcmohsin@gmail.com' },
} satisfies Record<string, ExternalLink>

export type SocialKey = keyof typeof socialLinks

/** Order of the social links, on the landing page and in the footer. */
export const socialOrder: SocialKey[] = ['linkedin', 'github', 'instagram', 'tiktok', 'x', 'email']

/**
 * What the email link opens:
 *  'gmail'    a Gmail draft addressed to you, in a new tab
 *  'mail-app' the visitor's default mail app (mailto:)
 */
export const emailOpensIn: 'gmail' | 'mail-app' = 'gmail'

/* ── Booking (the calendar in the contact section) ─────────── */

/**
 * The intro call people can book from the site (Ali, 2026-12-05).
 * Times are in `timezone`. `days`: 0 = Sunday ... 6 = Saturday.
 * `endpoint`: the Google Apps Script web app URL (scripts/booking/README.md).
 * While it is empty, a booking opens an email to Ali with the time filled in,
 * and the hours below are shown as open.
 */
export const booking = {
  title: 'Intro call',
  minutes: 15,
  price: 'Free',
  timezone: 'America/New_York',
  timezoneLabel: 'Eastern Time',
  /** Empty: the line above the calendar is hidden (Ali, 2026-12-11: less text). */
  line: 'Free, 15 minutes. Bring the problem, leave with a plan.',
  days: [1, 2, 3, 4, 5],
  start: '10:00',
  end: '17:00',
  step: 30,
  /** How far ahead people can book, in days. */
  horizon: 45,
  /** Earliest booking, in hours from now. */
  notice: 12,
  endpoint: 'https://script.google.com/macros/s/AKfycbyR-sK7gBrezr5UMLMH0PIAvAsIMvatq5UOmkoi-HdQ-8mMkyjELiazCEA5TNYgkoLZtQ/exec',
  /**
   * Push to Ali's phone (ntfy app, topic below) the moment someone books,
   * even if they never send the email (Ali, 2026-12-11: bookings were missed).
   * Holds the day, time and first name only: the topic is public in the page.
   */
  notifyTopic: 'ali-bookings-pz6hfmhzk1ne81',
}

/* ── Sections ──────────────────────────────────────────────── */

export const sections = {
  resources: {
    label: 'Resources',
    title: 'Free tools.',
    /**
     * Newest first. Short link: alimohsin.com/resources
     * To add a tool: copy one entry. The kicker says what it does in a few
     * words, the picture shows it working (808x420, dark, rounded corners).
     * A tool that runs without Claude goes in public/tools/<name>/index.html.
     * While the first link is '', the tool stays off the page.
     */
    items: [
      {
        name: 'Monthly Budget',
        kicker: 'Free · Budget planner',
        links: [{ label: 'Plan your month', href: '/tools/budget/', icon: '↗' }],
        needs: 'Your numbers stay in your browser.',
        image: {
          src: '/images/resources/budget.webp',
          alt: 'The budget planner: money left over, and a ring of monthly costs',
          width: 808,
          height: 420,
        },
        tone: 'wash',
      },
      {
        name: 'Claude List',
        kicker: 'Free · Mac widget',
        line: 'Everything that needs you, in one list.',
        /** The words of the line set in the brand red. */
        redWord: 'one list',
        body: 'Your own Claude checks your Gmail, Slack, Calendar and other connected apps, and puts only what needs you on your Mac desktop.',
        points: [
          'One glance instead of opening every app.',
          'Read-only checks. Your list stays on your Mac.',
          'Runs on your own Claude account. No new sign-up.',
        ],
        needs: 'Not affiliated with Anthropic.',
        links: [
          { label: 'Download for Mac', href: 'https://github.com/Paritybitz/claude-list/raw/main/Claude-List.dmg', icon: '↓' },
          { label: 'Code on GitHub', href: 'https://github.com/Paritybitz/claude-list', icon: '↗' },
        ],
        image: {
          src: '/images/resources/claude-list.webp',
          alt: 'The Claude List widget: four tasks that need you, with a red count',
          width: 808,
          height: 420,
        },
      },
      {
        name: 'Sleepy Mac',
        kicker: 'Free · Keeps Mac awake',
        links: [
          { label: 'Download for Mac', href: 'https://github.com/Paritybitz/sleepy-mac/raw/main/Sleepy-Mac.dmg', icon: '↓' },
          { label: 'Code on GitHub', href: 'https://github.com/Paritybitz/sleepy-mac', icon: '↗' },
        ],
        needs: 'Not affiliated with Apple.',
        image: {
          src: '/images/resources/sleepy-mac.webp',
          alt: 'A pixel MacBook fast asleep, and the same MacBook running with a coffee',
          width: 808,
          height: 420,
        },
        tone: 'wash',
      },
    ] satisfies Tool[] as Tool[],
  },
  /* Content, career and blog are off the page since 2026-12-28: the site is for
     business owners, brands go to Ali's Instagram. Kept here, not shown. */
  content: {
    label: 'Content',
    title: 'Content.',
    asOf: '2026-12-02',
    stats: [
      { value: '15.7K', label: 'views, best reel' },
      { value: '13.9K', label: 'TikTok likes' },
    ],
    reels: [
      {
        title: 'Prompting Claude like a software engineer',
        views: '15.7K',
        cover: '/images/reels/DgIXqGLx2K3.webp',
        loop: '/videos/reel-DgIXqGLx2K3.mp4',
        href: 'https://www.instagram.com/reel/DgIXqGLx2K3/',
      },
      {
        title: 'An AI agent for Shotted',
        views: '7,061',
        cover: '/images/reels/Dgi12D8KjKl.webp',
        loop: '/videos/reel-Dgi12D8KjKl.mp4',
        href: 'https://www.instagram.com/reel/Dgi12D8KjKl/',
      },
      {
        title: 'Warming up for 2027',
        views: '2,351',
        cover: '/images/reels/DgabW0QxEdW.webp',
        loop: '/videos/reel-DgabW0QxEdW.mp4',
        href: 'https://www.instagram.com/reel/DgabW0QxEdW/',
      },
    ] satisfies Reel[],
    /** The way in for brands: a full panel (Ali, 2026-12-28: "should be more prominent"). */
    partner: { label: 'Partner with me', subject: 'Brand partnership' },
    brands: [
      {
        name: 'Polar',
        role: 'Paid creator',
        href: 'https://polarbrowser.com',
        logo: '/images/content/polar.svg',
        videos: [
          {
            src: '/videos/polar.mp4',
            poster: '/images/content/polar-poster.webp',
            instagram: 'https://www.instagram.com/p/DettOdWAUE1/',
          },
          { src: '/videos/polar-2.mp4', poster: '/images/content/polar-2-poster.webp' },
        ],
      },
      {
        name: 'DevSignal',
        role: 'Creator',
        href: 'https://www.devsignal.com',
        logo: '/images/content/devsignal.png',
      },
    ] satisfies Brand[],
  },

  career: {
    label: 'Career',
    title: 'Career',
    roles: [
      {
        period: '2027',
        title: 'Software Engineering Analyst',
        organisation: 'Deloitte',
        logo: { deloitte: true },
        upcoming: true,
      },
      {
        period: '2026',
        title: 'Data Analytics Intern',
        organisation: 'Federal Reserve Board',
        logo: { mask: '/images/career/frb.svg', aspect: 1 },
        note: 'AI research platform for 20 auditors. Fraud dashboards, 40% faster decisions.',
      },
      {
        period: '2025–26',
        title: 'Lead Engineer',
        organisation: 'HackFax × PatriotHacks',
        logo: { src: '/images/career/hackfax.png' },
      },
      {
        period: '2025',
        title: 'AI/ML Developer Intern',
        organisation: 'Network Designs',
        logo: { mask: '/images/career/ndi.png', aspect: 318 / 197, ink: 'linear-gradient(90deg, currentColor 55%, #00a7e5 55% 91.5%, currentColor 91.5%)' },
        note: 'Content system for 500+ employees, 60% less overhead.',
      },
      {
        period: '2024',
        title: 'Data Scientist Intern',
        organisation: 'FiveRivers Technologies',
        logo: { mask: '/images/career/fiverivers.png', aspect: 520 / 99 },
        note: 'Computer vision on 2M+ frames for an AI basketball platform.',
      },
      {
        period: '2026',
        title: 'B.S. Applied Computer Science',
        organisation: 'George Mason University',
        logo: { mask: '/images/career/gm.png', aspect: 200 / 114 },
      },
    ] satisfies CareerRole[],
    resume: { src: '/images/resume.webp' },
  },

  blog: {
    label: 'Blog',
    title: 'Writing',
    /**
     * Newest first. Add a post, e.g.
     * { title: '…', date: '2026-11-12T14:30:00-05:00', summary: 'One line.', body: ['Paragraph one.'] }
     * The /blog-post skill (.claude/skills/blog-post) writes these for you.
     */
    posts: [
      {
        title: 'The weight of getting better',
        date: '2026-11-12T20:26:16-05:00',
        summary: 'I’m balancing an internship, two brands, school and family in Pakistan, and I’m not sure where the line is.',
        body: [
          'Some days I can’t tell if I’m working hard or working too much. Right now I’m interning at the Federal Reserve, building my personal brand, and making content for two tech brands while trying to get my foot in the door with both. I’m balancing school on top of that. And I’m trying to find a way to see my family in Pakistan before my full-time job starts in January.',
          'Some days, what overwhelms me is the feedback. I ask for it constantly, and it’s good feedback. The people I ask are knowledgeable, experts in their fields. I keep every note and try to apply it as I go, because I want my skills to improve as much as possible in as little time as possible. But even good feedback adds up.',
          'Then I look at the people I admire and what they’ve accomplished, and I don’t think I’m working more than they do. Maybe working this hard is just new to me. Or maybe I’m overworking myself.',
          'I don’t have the answer yet. Maybe this is part of becoming the person I’m aiming to be.',
        ],
      },
    ],
  } as { label: string; title: string; posts: BlogPost[] },
}

export type SectionId = 'how' | 'about' | 'resources'

/** The header: the three parts an owner needs, then the one call to action. */
export const nav: { id: SectionId; label: string }[] = [
  { id: 'how', label: 'How it works' },
  { id: 'about', label: 'About' },
]

/** The one call to action. `book` is the calendar in the contact section. */
export const navCta = { id: 'book', label: 'Book a call' } as const

/** Old section links that now land somewhere else. */
export const anchorAlias: Record<string, string> = { work: 'how', services: 'how', content: 'how', demo: 'how', steps: 'how', career: 'about', photography: 'about' }
