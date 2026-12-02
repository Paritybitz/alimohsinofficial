/**
 * ─────────────────────────────────────────────────────────────
 *  PORTFOLIO CONTENT. The only file you need to edit.
 * ─────────────────────────────────────────────────────────────
 *
 *  All text, links and images on the site live here.
 *  Sources (2026-12-02): local repos in ~/Documents/Github, LinkedIn,
 *  Instagram (@aali.mohsin), TikTok (@aali.mohsin), the résumé and the
 *  Ali-Computer vault. Numbers keep the date they were read.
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

export interface Project {
  name: string
  /** e.g. '2026' or '2025 – 2026' */
  year: string
  role: string
  /** One line: what it is. */
  summary: string
  /** Optional short origin story, shown in italics. */
  story?: string
  /** Up to three, with numbers where there are any. */
  points: string[]
  tags: string[]
  links: ExternalLink[]
  /** A screenshot or frames. Without one, an ink ensō is drawn instead. */
  image?: Media
  /** 'contain' for logos and crests. Default: fill the frame. */
  fit?: 'cover' | 'contain'
}

export interface Reel {
  title: string
  date: string
  /** As shown on Instagram, with the date it was read (see content.asOf). */
  views: string
  cover: string
  href: string
  partner?: string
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
  description: string
  videos?: ContentVideo[]
}

export interface CareerRole {
  title: string
  organisation: string
  period: string
  points: string[]
  /** The next role, not started yet. */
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
  metaDescription:
    'Ali Mohsin, software engineer and creator in Washington, DC. AI tools, products and short videos about getting hired and using AI at work.',
}

/* ── About (first thing under the hero) ─────────────────────── */

export const about = {
  portrait: { src: '/images/about/ali.webp', alt: 'Portrait of Ali Mohsin', width: 730, height: 1100 },
  lead: 'I build AI tools that people use at work, and I make short videos that show how.',
  body: [
    'I study Applied Computer Science at George Mason University and graduate in December 2026. This year I built an AI research platform for auditors at the Federal Reserve Board. In January 2027 I start as a Software Engineering Analyst at Deloitte.',
    'I applied to 400 jobs before that offer came. Now I share what worked, 30 seconds at a time, cut by an AI editor I built for it.',
    'On weekends I referee soccer. One of my projects started at halftime.',
  ],
  facts: [
    { label: 'Based', value: 'Washington, DC' },
    { label: 'Studying', value: 'GMU, B.S. Applied CS, Dec 2026' },
    { label: 'Next', value: 'Deloitte, Jan 2027' },
    { label: 'Making', value: '@aali.mohsin' },
  ],
}

/* ── Social links ──────────────────────────────────────────── */

export const socialLinks = {
  linkedin: { label: 'LinkedIn', href: 'https://www.linkedin.com/in/alimohsin05/' },
  github: { label: 'GitHub', href: 'https://github.com/Paritybitz' },
  instagram: { label: 'Instagram', href: 'https://www.instagram.com/aali.mohsin/' },
  tiktok: { label: 'TikTok', href: 'https://www.tiktok.com/@aali.mohsin' },
  /** Use the plain address, e.g. 'hello@example.com'. */
  email: { label: 'Email', href: 'aliugcmohsin@gmail.com' },
} satisfies Record<string, ExternalLink>

export type SocialKey = keyof typeof socialLinks

/**
 * What the email link opens:
 *  'gmail'    a Gmail draft addressed to you, in a new tab
 *  'mail-app' the visitor's default mail app (mailto:)
 */
export const emailOpensIn: 'gmail' | 'mail-app' = 'gmail'

/* ── Sections ──────────────────────────────────────────────── */

export const sections = {
  work: {
    label: 'Projects',
    title: 'Selected work',
    intro: 'Things I built, what they do, and what they taught me.',
    items: [
      {
        name: 'AI Video Editor',
        year: '2026',
        role: 'Solo build',
        summary: 'Claude Code as the editor for my Instagram reels.',
        points: [
          'Raw phone takes in, finished vertical reels out: on-device transcription at about 11× real time, cuts for misspeaks and pauses, captions, zooms, B-roll, sound and render.',
          'Two gates before anything exports: a verbatim check that fails a render with a re-said or clipped word, and an audio check after mastering to −14 LUFS.',
          'Every note I give becomes a numbered rule the editor follows next time. About 4,600 lines of Python across 18 engine modules.',
        ],
        tags: ['Claude Code', 'Python', 'FFmpeg', 'faster-whisper'],
        links: [],
        image: {
          src: '/images/work/ai-video-editor.webp',
          alt: 'Three frames from reels cut by the AI video editor',
          width: 1440,
          height: 854,
        },
      },
      {
        name: 'HackFax × PatriotHacks',
        year: '2025 – 2026',
        role: 'Lead engineer',
        summary: "The official site for George Mason University's MLH hackathon and CTF, February 13–15, 2026.",
        points: [
          'One page carries the whole event: registration, a live countdown, the three-day schedule across four campus venues, volunteer and judge sign-ups, FAQ and code of conduct.',
          'Presents 16 sponsors and supporters, including Microsoft, AWS, EY, Peraton and Red Bull.',
          'Built with Om Jatinchandra Patel while I was CTO of the GMU CS Club.',
        ],
        tags: ['Next.js', 'Web', 'MLH'],
        links: [{ label: 'Visit the site', href: 'https://www.hackfaxpatriothacks.org/' }],
        image: {
          src: '/images/work/hackfax.webp',
          alt: 'The HackFax × PatriotHacks homepage with its fox mascot and countdown',
          width: 1800,
          height: 1125,
        },
      },
      {
        name: 'Street2Elite',
        year: '2025',
        role: 'Product and engineering',
        summary: 'A platform and operating system for a youth football academy in London.',
        story:
          'It started in a ten-minute halftime at a tournament I was refereeing. I mapped the owner’s problems on the spot, and he had a working demo that week.',
        points: [
          'Player registration with photo and medical-form uploads, an admin approval workflow, and session booking on an interactive calendar.',
          'Separate dashboards for admins and parents, updating in real time the moment a player is approved.',
          'Designed the business around the product: an eight-part operating brief and an AI leadership team of 8 Claude Code agents and 11 skills.',
        ],
        tags: ['Next.js 15', 'Supabase', 'PostgreSQL', 'Claude Code'],
        links: [{ label: 'Code', href: 'https://github.com/Paritybitz/street2elite' }],
        image: {
          src: '/images/work/street2elite.webp',
          alt: 'The Street2Elite landing page: "Elite training. Elite results."',
          width: 1800,
          height: 1125,
        },
      },
      {
        name: 'AXON',
        year: '2026',
        role: 'Engineering',
        summary: 'Commerce backend, business systems and a self-hosted payment processor.',
        points: [
          'Runs its own payment processor: a self-hosted BTCPay Server with a watch-only wallet, so the server never holds a spendable key.',
          'Signed (HMAC-SHA256) webhooks feed one idempotent settlement path, with a 15-minute reconciliation job for dropped webhooks. Underpaid payments go to review, never to fulfilment.',
          'Addresses encrypted per row (AES-256-GCM), two-factor auth for admins, and a back office for orders and inventory: 42 API routes and 30 migrations over 97 commits.',
        ],
        tags: ['Next.js 16', 'Supabase', 'BTCPay Server', 'GitHub Actions'],
        links: [],
      },
      {
        name: 'QuickVault',
        year: '2026',
        role: 'iOS app',
        summary: 'Budgeting for creators whose income arrives in uneven 1099 payouts.',
        points: [
          'Every payout is split in order: a tax reserve (25, 30 or 35%), a baseline for bills, then savings, retirement and investing.',
          'Estimates 2026 federal and self-employment tax, and coaches without a network: fully offline on SwiftData.',
          'About 2,000 lines of SwiftUI, covered by unit tests.',
        ],
        tags: ['SwiftUI', 'SwiftData', 'Swift Testing'],
        links: [],
        image: {
          src: '/images/work/quickvault.webp',
          alt: 'Three QuickVault screens with sample data: home, splitting a payout, and the tax reserve',
          width: 1836,
          height: 1320,
        },
      },
      {
        name: 'Pantry Chef',
        year: '2026',
        role: 'Course project, SWE 432',
        summary: 'Cook with what you already have.',
        points: [
          'Tick the ingredients in your kitchen and it ranks 30 recipes by fit, with key ingredients weighted three times more than extras.',
          'Plans the fewest items to buy to unlock the next recipe.',
          'No frameworks: plain JavaScript modules, PHP and PostgreSQL, shipped in Docker on Render.',
        ],
        tags: ['JavaScript', 'PHP', 'PostgreSQL', 'Docker'],
        links: [{ label: 'Try it', href: 'https://pantry-chef-avqd.onrender.com/' }],
      },
    ] satisfies Project[],
    /** Older public repositories, listed in one line each. */
    earlier: [
      { name: 'FastStack', note: 'Chat with your documents: RAG on Qdrant.', href: 'https://github.com/Paritybitz/faststack' },
      { name: 'PDF Semantic Search', note: 'Finds the PDF that holds the closest passage.', href: 'https://github.com/Paritybitz/PDF-Semantic-Search-Engine' },
      { name: 'Financial Analyst', note: 'Live market data, quant analysis and a mobile front end.', href: 'https://github.com/Paritybitz/financial-analyst' },
      { name: 'Pose Detection', note: 'YOLOv8 and MediaPipe on video.', href: 'https://github.com/Paritybitz/YOLOv8-Mediapipe-Pose-Detection' },
    ],
  },

  content: {
    label: 'Content',
    title: 'Short videos',
    intro:
      'Thirty-second videos about getting hired and using AI at work. Filmed on my phone, cut by the editor above.',
    asOf: '2026-12-02',
    stats: [
      { value: '15.7K', label: 'views on my best reel' },
      { value: '1,942', label: 'followers on Instagram' },
      { value: '13.9K', label: 'likes on TikTok' },
    ],
    reels: [
      {
        title: 'How I give prompts to Claude as a straight software engineer',
        date: '2026-11-24',
        views: '15.7K',
        cover: '/images/reels/DgIXqGLx2K3.webp',
        href: 'https://www.instagram.com/reel/DgIXqGLx2K3/',
      },
      {
        title: 'Learn, learn, learn',
        date: '2026-11-17',
        views: '3,177',
        cover: '/images/reels/Df3W1MkK9Tb.webp',
        href: 'https://www.instagram.com/reel/Df3W1MkK9Tb/',
      },
      {
        title: 'Your self-development holds up a mirror',
        date: '2026-11-25',
        views: '2,743',
        cover: '/images/reels/DgK9aQgRyK3.webp',
        href: 'https://www.instagram.com/reel/DgK9aQgRyK3/',
      },
      {
        title: 'Jobless? The tech space right now',
        date: '2026-11-20',
        views: '2,739',
        cover: '/images/reels/Df-25D4KMos.webp',
        href: 'https://www.instagram.com/reel/Df-25D4KMos/',
      },
      {
        title: 'Trillion-dollar mind',
        date: '2026-11-23',
        views: '2,670',
        cover: '/images/reels/DgGsuNAKacQ.webp',
        href: 'https://www.instagram.com/reel/DgGsuNAKacQ/',
      },
      {
        title: 'How to land a full-time job',
        date: '2026-11-27',
        views: '2,660',
        cover: '/images/reels/DgQ0L9YqrU4.webp',
        href: 'https://www.instagram.com/reel/DgQ0L9YqrU4/',
      },
      {
        title: 'Warming up for 2027',
        date: '2026-12-01',
        views: '2,351',
        cover: '/images/reels/DgabW0QxEdW.webp',
        href: 'https://www.instagram.com/reel/DgabW0QxEdW/',
      },
      {
        title: 'Do this if you don’t feel like editing your videos',
        date: '2026-11-26',
        views: '1,124',
        cover: '/images/reels/DgOGMapKmnR.webp',
        href: 'https://www.instagram.com/reel/DgOGMapKmnR/',
        partner: 'Polar',
      },
    ] satisfies Reel[],
    brands: [
      {
        name: 'Polar',
        role: 'Paid UGC creator',
        href: 'https://polarbrowser.com',
        logo: '/images/content/polar.svg',
        description:
          'An AI browser that carries out work from plain-language instructions, from quick requests to hours-long research, recruiting and sales tasks.',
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
        role: 'UGC creator',
        href: 'https://www.devsignal.com',
        logo: '/images/content/devsignal.png',
        description:
          'A remote-engineering talent firm that finds, screens and places senior engineers with companies on short notice.',
      },
    ] satisfies Brand[],
  },

  career: {
    label: 'Career',
    title: 'Career',
    intro: 'Three internships and a lead engineering role since 2024, across machine learning, computer vision and AI tooling.',
    roles: [
      {
        title: 'Software Engineering Analyst',
        organisation: 'Deloitte · Government & Public Services',
        period: 'From Jan 2027',
        points: [],
        upcoming: true,
      },
      {
        title: 'Data Analytics Intern',
        organisation: 'Federal Reserve Board · Office of Inspector General',
        period: 'May – Nov 2026',
        points: [
          'Led a retrieval-augmented AI platform on AWS Bedrock that indexes 500+ audit documents with semantic search and source references, for 20 IT auditors.',
          'Power BI dashboards across three fraud investigations flagged 15 indicators and sped up auditor decisions by 40%.',
          'Turned federal guidance on AI use into 24 leading practices and a risk framework for auditors.',
        ],
      },
      {
        title: 'Lead Engineer',
        organisation: 'HackFax × PatriotHacks',
        period: 'Sep 2025 – Feb 2026',
        points: ["Built the official site for George Mason's MLH-backed hackathon."],
      },
      {
        title: 'AI/ML Software Developer Intern',
        organisation: 'Network Designs, Inc.',
        period: 'May – Aug 2025',
        points: [
          'Worked on an enterprise iOS and Android app with an AI HR assistant and real-time content for 500+ employees.',
          'Built its headless Strapi CMS (PostgreSQL, REST, role-based access, Azure AD SSO, Firebase Messaging), cutting content overhead by 60%.',
          'Designed a code-modernisation blueprint (FastAPI, LangChain, Qdrant) that cut analysis time by 80%, and a YOLOv8 vision prototype at 92% accuracy.',
        ],
      },
      {
        title: 'Data Scientist Intern',
        organisation: 'FiveRivers Technologies · Ballogy',
        period: 'May – Aug 2024',
        points: [
          'YOLOv8 and MediaPipe pose detection on AWS EC2 auto-annotated 2M+ frames for an AI basketball platform used by 100+ coaches.',
          'An S3 image pipeline with edge detection cut false positives by 94%.',
        ],
      },
      {
        title: 'Referee',
        organisation: 'U.S. Soccer Federation',
        period: 'Since Nov 2021',
        points: ['Weekend matches. A call in two seconds, with fifty parents disagreeing.'],
      },
    ] satisfies CareerRole[],
    education: {
      school: 'George Mason University',
      degree: 'B.S. Applied Computer Science, software engineering',
      period: 'Graduating Dec 2026',
      note: 'CTO of the GMU CS Club and the official GMU hackathon.',
    },
    resume: { src: '/images/resume.webp', alt: 'Ali Mohsin résumé', width: 1190, height: 1542 },
  },

  blog: {
    label: 'Blog',
    title: 'Writing',
    intro: 'Notes on building, creating and seeing.',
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
  } as { label: string; title: string; intro: string; posts: BlogPost[] },
}

export type SectionId = 'work' | 'content' | 'career' | 'blog'

/** Navigation order. */
export const sectionOrder: SectionId[] = ['career', 'work', 'content', 'blog']
