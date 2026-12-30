/**
 * alimohsin.com/partner: the demo videos, in the order Ali picked (2026-12-31).
 * No company names, labels or view counts. Files: public/videos/demos/.
 * `alt` is only read out by screen readers. `silent` = the video has no sound.
 */
export const demos = [
  { id: 'talk', alt: 'Ali in a blue sweater, talking to the camera at home', silent: false },
  { id: 'coffee', alt: 'Ali at his laptop with a cup of coffee', silent: false },
  { id: 'tool', alt: 'Ali in a navy shirt, showing a small Mac tool he built', silent: false },
  { id: 'phone', alt: 'Ali in a yellow jacket, talking behind his laptop', silent: false },
  { id: 'walk', alt: 'Ali in a blue sweater, walking up to the camera', silent: true },
] as const
