# Ali Mohsin — personal site

Live at [alimohsin.com](https://alimohsin.com) (GitHub Pages; a push to `main` deploys).

Ink on paper. The "Cut nib" brand design (the man sitting at the edge of the
ink cliff, the slanted "o" in Mohsin) drawn live in WebGL, with a light /
dark / system theme.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build into dist/
npm run lint
```

## Where things are

| Path | What |
|---|---|
| `src/data/portfolio.ts` | **All content**: about, projects, reels, brands, career, blog posts, links. Edit text here. |
| `src/data/brandMarks.ts` | The wordmark and Urdu name, traced to vectors from the design (from `scripts/brand/*-traced.svg`). |
| `src/gl/engine.ts` | The ink engine: one fixed WebGL2 canvas. Paper fibres, a stable-fluids "water" the pointer stirs, suminagashi ink drops (concentric rings that push each other outwards), and planes that draw images, the cliff and ensō circles where their DOM placeholders are. |
| `src/gl/shaders.ts` | All GLSL. |
| `src/lib/scroll.ts` | Inertial scroll that moves the page in the same frame the canvas draws, so images never lag text. Native scrolling still drives it. |
| `src/lib/theme.ts` | Light / dark / system, saved in `localStorage`, spread from the toggle with a View Transition. `index.html` applies it before first paint. |
| `src/components/` | `Site` (frame loop, dialogs), `Hero`, `Header`, `Chapters` (About, Work, Content, Career, Writing, Contact), `Ink` (InkImage, InkEnso, Wordmark, UrduName). |
| `public/images/` | `brand/` (cliff, brush stroke), `work/` (project shots), `reels/` (Instagram covers), `about/`, `content/`, `og.jpg`. |

## How the ink works

- **Images** are real `<img>` elements for layout, screen readers and the
  no-WebGL fallback; the engine draws over them as an ink-wash print that
  arrives through an ink-bleed edge. On hover, colour floods in through
  rings. On phones, colour comes in as an image reaches the middle of the
  screen.
- **Water**: tap or click anywhere that is not a link to drop ink. The
  pointer stirs the rings; a slow current marbles them; they fade over about
  a minute. Automatic drops avoid text.
- **Fallbacks**: no float render targets → rings without currents; no
  WebGL2 → plain images and CSS paper grain; reduced motion → no movement,
  everything shown at once.

## Fonts

All SIL Open Font License, self-hosted (licences next to the files in
`src/assets/fonts/`): DM Serif Display, Instrument Serif, Manrope, and a
Shippori Mincho subset for the chapter numerals 序 一 二 三 四 結. The name
itself is not a font: it is the designer's lettering, traced.

## Blog posts

Use the `/blog-post` skill (`.claude/skills/blog-post`). Posts live in
`sections.blog.posts` in `src/data/portfolio.ts`.
