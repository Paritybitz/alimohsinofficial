/**
 * Depth on scroll (Ali, 2026-12-28: "i want a parallax scrolling
 * experience"). `data-drift="0.2"`: the block moves slower than the page,
 * as if it is further away; a negative number is closer and moves faster.
 * It is at its own place when it is in the middle of the screen. The page's
 * frame loop calls update, so the WebGL pictures move in the same frame.
 */
export class Parallax {
  private items: { el: HTMLElement; k: number; mid: number; at: number }[] = []
  private readonly still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  private readonly observer: ResizeObserver
  private readonly content: HTMLElement

  constructor(content: HTMLElement) {
    this.content = content
    this.observer = new ResizeObserver(() => this.measure())
    this.observer.observe(content)
  }

  measure() {
    if (this.still) return
    const top = this.content.getBoundingClientRect().top
    const soft = window.innerWidth <= 640 ? 0.5 : 1
    this.items = [...this.content.querySelectorAll<HTMLElement>('[data-drift]')].map((el) => {
      el.style.transform = ''
      const r = el.getBoundingClientRect()
      return { el, k: Number(el.dataset.drift) * soft, mid: r.top - top + r.height / 2, at: NaN }
    })
  }

  update(scroll: number) {
    const h = window.innerHeight
    for (const it of this.items) {
      const from = scroll + h / 2 - it.mid
      if (Math.abs(from) > h * 1.6) continue
      const y = Math.round(Math.max(-h, Math.min(h, from)) * it.k * 10) / 10
      if (y === it.at) continue
      it.at = y
      it.el.style.transform = `translate3d(0, ${y}px, 0)`
    }
  }

  destroy() {
    this.observer.disconnect()
    for (const { el } of this.items) el.style.transform = ''
  }
}
