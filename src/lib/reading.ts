const WORDS_PER_MINUTE = 220

/** "3 min read", from a post's paragraphs. */
export function readingTime(body: string[]) {
  const words = body.join(' ').trim().split(/\s+/).filter(Boolean).length
  return `${Math.max(1, Math.round(words / WORDS_PER_MINUTE))} min read`
}
