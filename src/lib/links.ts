import { emailOpensIn, socialLinks, type SocialKey } from '../data/portfolio'

/** Turns a configured value into a usable href. Empty stays empty. */
export function resolveHref(key: SocialKey | null, href: string): string {
  const value = href.trim()
  if (!value) return ''
  if (key === 'email') {
    const address = value.replace(/^mailto:/, '')
    return emailOpensIn === 'gmail'
      ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(address)}`
      : `mailto:${address}`
  }
  return value
}

/** A new email to Ali with a subject and body filled in (same app as the email link). */
export function composeHref(subject: string, body: string): string {
  const address = socialLinks.email.href.replace(/^mailto:/, '').trim()
  return emailOpensIn === 'gmail'
    ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(address)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    : `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

export function socialHref(key: SocialKey): string {
  return resolveHref(key, socialLinks[key].href)
}
