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

export interface Reel {
  title: string
  views: string
  cover: string
  href: string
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
  subtitle: 'Software engineer and creator.',
  pageTitle: 'Ali Mohsin',
  metaDescription: 'Ali Mohsin builds AI products that do real work, and makes the videos that explain them.',
}

/* ── The offer (landing page) ──────────────────────────────── */

/**
 * What a business reads first, under the name (leads redesign, 2026-12-11:
 * Ali, "redesign my website so that it gets the most amount of leads").
 * One offer, one call to action, three true numbers. Every number here is
 * also on the page further down.
 */
export const offer = {
  headline: 'AI tools that do the busywork for your business.',
  /** The words of the headline set in the brand red. */
  redWord: 'busywork',
  line: 'I build agents, automations and apps. I also make short videos that show your product working.',
  cta: 'Book a free 15-minute call',
  /** Second, quieter way in. */
  ctaAlt: 'or email me',
  proof: ['AI platform for 20 Federal Reserve auditors', '15.7K views on one reel', 'Paid creator for Polar'],
}

/* ── About ─────────────────────────────────────────────────── */

export const about = {
  portrait: {
    src: '/images/about/ali.webp',
    alt: 'Ali Mohsin at blue hour by the Potomac, Washington, DC',
    width: 1051,
    height: 1400,
  },
  lead: 'I build AI that does real work, and I make people want to use it.',
  /** The one word of the lead set in the brand red. */
  redWord: 'real',
  /**
   * What a business can hire Ali for (leads redesign, 2026-12-11). Each one
   * ends on proof that is already true and on the page. `jump` scrolls to it.
   */
  services: [
    {
      title: 'AI agents and automations',
      text: 'An AI that takes a repeat job off your team: research, content, covering shifts.',
      proof: 'An AI research platform for 20 Federal Reserve auditors. A content system for 500+ employees, 60% less overhead.',
      jump: { label: 'See the career', to: 'career' as SectionId },
    },
    {
      title: 'Apps and websites',
      text: 'Sites and apps your customers and staff use: sign-ups, bookings, dashboards.',
      proof: 'Street2Elite went from a halftime pitch to a working demo in one week.',
      jump: { label: 'See the work', to: 'work' as SectionId },
    },
    {
      title: 'Short videos',
      text: 'Short videos that show your product doing its job, in my own style.',
      proof: 'Paid creator for Polar. 15.7K views on my best reel.',
      jump: { label: 'See the videos', to: 'content' as SectionId },
    },
  ],
  facts: 'Washington, DC · B.S. Applied Computer Science, George Mason ’26',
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
  line: 'Your product, your process, or a video. Fifteen minutes to see if we fit.',
  /** What the visitor gets from the call, shown beside the calendar (leads redesign, 2026-12-11). */
  steps: [
    'You tell me the job you want done.',
    'I tell you if I can build it, and how.',
    'Free, 15 minutes, no sales deck.',
  ],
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
    intro: 'Things I built for you to use. Free and open source.',
    /** Newest first. Short link: alimohsin.com/resources */
    items: [
      {
        name: 'Claude List',
        kicker: 'Free · Mac widget · Open source',
        line: 'Everything that needs you, in one list.',
        /** The words of the line set in the brand red. */
        redWord: 'one list',
        body: 'Your own Claude checks your Gmail, Slack, Calendar and other connected apps, and puts only what needs you on your Mac desktop.',
        points: [
          'One glance instead of opening every app.',
          'Read-only checks. Your list stays on your Mac.',
          'Runs on your own Claude account. No new sign-up.',
        ],
        needs: 'Needs macOS 14 or newer, a paid Claude plan and Claude Code. Not made by or affiliated with Anthropic.',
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
    ],
  },
  work: {
    label: 'Work',
    title: 'Selected work',
    intro: 'Real builds, with the numbers.',
    items: [
      {
        name: 'Street2Elite',
        year: '2025',
        line: 'For a youth football academy: sign-ups, approvals and bookings in one place.',
        metrics: [
          { value: '1 week', label: 'from a halftime pitch to a demo' },
          { value: '2', label: 'dashboards: parents and staff' },
        ],
        tags: ['Next.js', 'Supabase'],
        links: [{ label: 'Code', href: 'https://github.com/Paritybitz/street2elite' }],
        image: {
          src: '/images/work/street2elite.webp',
          alt: 'The Street2Elite landing page',
          width: 1800,
          height: 1125,
        },
      },
      {
        name: 'HackFax × PatriotHacks',
        year: '2026',
        line: "The official site for George Mason's MLH hackathon. I led the build.",
        metrics: [
          { value: '16', label: 'sponsors, incl. Microsoft and AWS' },
          { value: '3', label: 'days, 4 venues, one page' },
        ],
        tags: ['Next.js', 'MLH'],
        links: [{ label: 'Visit', href: 'https://www.hackfaxpatriothacks.org/' }],
        image: {
          src: '/images/work/hackfax.webp',
          alt: 'The HackFax × PatriotHacks homepage',
          width: 1800,
          height: 1125,
        },
      },
      {
        name: 'AI Video Editor',
        year: '2026',
        line: 'Raw phone takes in, finished reels out. My whole edit runs on it.',
        metrics: [
          { value: '11×', label: 'faster than real time' },
          { value: '3', label: 'quality checks before export' },
          { value: '46', label: 'rules learned from my notes' },
        ],
        tags: ['Claude Code', 'Python', 'FFmpeg'],
        links: [],
        image: {
          src: '/images/work/ai-video-editor.webp',
          alt: 'Ali at his filming setup: camera rig, monitors and a table',
          width: 1320,
          height: 868,
        },
        tone: 'color',
      },
      {
        name: 'QuickVault',
        year: '2026',
        line: 'Money for creators paid in uneven chunks: every payout split, taxes set aside.',
        metrics: [
          { value: '25–35%', label: 'held for tax, automatically' },
          { value: '0', label: 'servers: fully on-device' },
        ],
        tags: ['SwiftUI', 'iOS'],
        links: [],
        image: {
          src: '/images/work/quickvault.webp',
          alt: 'Three QuickVault screens with sample data',
          width: 1836,
          height: 1320,
        },
      },
    ] satisfies Project[],
  },

  content: {
    label: 'Videos',
    title: 'Videos people watch.',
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
        href: 'https://www.instagram.com/reel/DgIXqGLx2K3/',
      },
      {
        title: 'An AI agent for Shotted',
        views: '7,061',
        cover: '/images/reels/Dgi12D8KjKl.webp',
        href: 'https://www.instagram.com/reel/Dgi12D8KjKl/',
      },
      {
        title: 'Warming up for 2027',
        views: '2,351',
        cover: '/images/reels/DgabW0QxEdW.webp',
        href: 'https://www.instagram.com/reel/DgabW0QxEdW/',
      },
    ] satisfies Reel[],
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
        upcoming: true,
      },
      {
        period: '2026',
        title: 'Data Analytics Intern',
        organisation: 'Federal Reserve Board',
        note: 'AI research platform for 20 auditors. Fraud dashboards, 40% faster decisions.',
      },
      {
        period: '2025–26',
        title: 'Lead Engineer',
        organisation: 'HackFax × PatriotHacks',
      },
      {
        period: '2025',
        title: 'AI/ML Developer Intern',
        organisation: 'Network Designs',
        note: 'Content system for 500+ employees, 60% less overhead.',
      },
      {
        period: '2024',
        title: 'Data Scientist Intern',
        organisation: 'FiveRivers Technologies',
        note: 'Computer vision on 2M+ frames for an AI basketball platform.',
      },
      {
        period: '2026',
        title: 'B.S. Applied Computer Science',
        organisation: 'George Mason University',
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

export type SectionId = 'services' | 'resources' | 'work' | 'content' | 'career' | 'blog'

/**
 * The header (leads redesign, 2026-12-11): what a business needs, in the
 * order it decides, then one red call to action that is always on screen.
 * Resources stays in the nav, so it is still easy to find (Ali, 2026-12-10);
 * alimohsin.com/resources still jumps to it.
 */
export const nav: { id: SectionId; label: string; phone?: boolean }[] = [
  { id: 'services', label: 'Services', phone: false },
  { id: 'work', label: 'Work' },
  { id: 'content', label: 'Videos' },
  { id: 'resources', label: 'Resources' },
]

/** The one call to action. `book` is the calendar in the contact section. */
export const navCta = { id: 'book', label: 'Book a call' } as const
