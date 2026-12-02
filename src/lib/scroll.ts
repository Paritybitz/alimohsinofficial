/**
 * Inertial page scroll that stays in lock-step with the WebGL canvas.
 *
 * The page content is fixed and moved with a transform each frame, from the
 * same rAF that draws the canvas, so images drawn in WebGL never lag behind
 * the text. The real document still scrolls (body gets the content height),
 * so the scrollbar, keyboard, wheel, touch and anchor jumps all keep working.
 * Touch screens and reduced motion get no easing (1:1 with the finger).
 */
export class SmoothScroll {
  current = 0
  target = 0
  velocity = 0
  private readonly ease: number
  private readonly observer: ResizeObserver
  private readonly onFocus: (e: FocusEvent) => void
  private readonly content: HTMLElement

  constructor(content: HTMLElement) {
    this.content = content
    const coarse = window.matchMedia('(pointer: coarse)').matches
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    this.ease = coarse || reduced ? 1 : 0.095

    document.documentElement.classList.add('virtual-scroll')
    this.observer = new ResizeObserver(() => this.measure())
    this.observer.observe(content)
    this.measure()
    this.current = this.target = window.scrollY

    // Keyboard focus moving to something off screen: bring it into view.
    this.onFocus = (e) => {
      const el = e.target as HTMLElement | null
      if (!el || !content.contains(el)) return
      const r = el.getBoundingClientRect()
      if (r.top < 80 || r.bottom > window.innerHeight - 40) {
        window.scrollTo({ top: this.target + r.top - window.innerHeight * 0.35, behavior: 'instant' as ScrollBehavior })
      }
    }
    document.addEventListener('focusin', this.onFocus)
  }

  measure() {
    document.body.style.height = `${Math.ceil(this.content.getBoundingClientRect().height)}px`
  }

  /** Scroll so an element sits near the top. */
  scrollToElement(el: HTMLElement, offset = 0) {
    const top = el.getBoundingClientRect().top + this.current - offset
    window.scrollTo({ top, behavior: (this.ease >= 1 ? 'smooth' : 'instant') as ScrollBehavior })
  }

  update(dt: number) {
    this.target = window.scrollY
    const previous = this.current
    const k = this.ease >= 1 ? 1 : 1 - Math.pow(1 - this.ease, dt * 60)
    this.current += (this.target - this.current) * k
    if (Math.abs(this.target - this.current) < 0.1) this.current = this.target
    this.velocity = (this.current - previous) / Math.max(dt, 1 / 240)
    this.content.style.transform = `translate3d(0, ${-this.current}px, 0)`
  }

  destroy() {
    this.observer.disconnect()
    document.removeEventListener('focusin', this.onFocus)
    document.documentElement.classList.remove('virtual-scroll')
    document.body.style.height = ''
    this.content.style.transform = ''
  }
}
