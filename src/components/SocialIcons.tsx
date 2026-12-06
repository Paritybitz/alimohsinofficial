import type { SocialKey } from '../data/portfolio'

/* Outline icons adapted from Lucide (ISC licence), drawn with sharp joins. */
const paths: Record<SocialKey, React.JSX.Element> = {
  linkedin: (
    <>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <rect width="4" height="4" x="2" y="2" />
    </>
  ),
  github: (
    <>
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </>
  ),
  instagram: (
    <>
      <rect width="20" height="20" x="2" y="2" rx="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <path d="M17.5 6.5h.01" />
    </>
  ),
  tiktok: <path d="M15.5 3c.35 2.5 1.95 4.05 4.5 4.25v3.15c-1.6 0-3.05-.45-4.4-1.3V15a6 6 0 1 1-6-6v3.2a2.8 2.8 0 1 0 2.8 2.8V3z" />,
  // The X mark as an outline: the wide stroke as a slanted bar, the thin stroke broken across it.
  x: (
    <>
      <path d="M4 4h4.6L20 20h-4.6z" />
      <path d="M20 4l-6.65 7.35M10.65 12.65 4 20" />
    </>
  ),
  email: (
    <>
      <rect width="20" height="16" x="2" y="4" />
      <path d="m22 6-10 7L2 6" />
    </>
  ),
}

export function SocialIcon({ name }: { name: SocialKey }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name]}
    </svg>
  )
}
