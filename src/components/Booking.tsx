import { useEffect, useLayoutEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import { booking } from '../data/portfolio'
import { getEngine } from '../gl/store'
import { composeHref } from '../lib/links'

/**
 * Book an intro call. Layout and steps after amanzeb.com/book (Ali,
 * 2026-12-11: "look how amanzeb.com did it", "keep it my theme"): one card,
 * the call on the left, the month on the right, the times open beside it
 * once a day is chosen, then the form takes the calendar's place. Ali's
 * paper, ink and fonts; hairlines instead of shadows; no glossy buttons.
 * The card arranges itself by its own width (container queries), so the
 * same booking sits in Contact and in the full page that "Book a call" opens.
 *
 * With booking.endpoint set (Google Apps Script, scripts/booking/) the times
 * come from Ali's calendar and a booking goes straight onto it. Without it,
 * the configured hours are shown and "Request" opens an email to Ali.
 */

type Step = 'date' | 'form' | 'sent'
interface Ymd {
  y: number
  m: number // 0-11
  d: number
}

const WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
const pad = (n: number) => String(n).padStart(2, '0')
const keyOf = ({ y, m, d }: Ymd) => `${y}-${pad(m + 1)}-${pad(d)}`
const weekday = ({ y, m, d }: Ymd) => new Date(Date.UTC(y, m, d)).getUTCDay()
const addDays = ({ y, m, d }: Ymd, n: number): Ymd => {
  const t = new Date(Date.UTC(y, m, d + n))
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate() }
}
const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5))
const toHhmm = (min: number) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`
const label12 = (hhmm: string) => {
  const h = Number(hhmm.slice(0, 2))
  return `${((h + 11) % 12) + 1}:${hhmm.slice(3, 5)} ${h < 12 ? 'am' : 'pm'}`
}
const longDate = (k: Ymd) =>
  new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(
    new Date(Date.UTC(k.y, k.m, k.d)),
  )
/** "EST" in winter, "EDT" in summer: what the clock says on the day of the call. */
const zoneName = (k: Ymd) =>
  new Intl.DateTimeFormat('en-US', { timeZone: booking.timezone, timeZoneName: 'short' })
    .formatToParts(new Date(Date.UTC(k.y, k.m, k.d, 17)))
    .find((p) => p.type === 'timeZoneName')?.value ?? 'ET'
const monthName = (y: number, m: number) =>
  new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m, 1)))

/** Now, in the booking time zone. */
function zoneNow(): Ymd & { min: number } {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: booking.timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date())
      .map((p) => [p.type, p.value]),
  )
  return { y: +parts.year, m: +parts.month - 1, d: +parts.day, min: +parts.hour * 60 + +parts.minute }
}

/** The hours from the config, minus what is too soon. */
function configSlots(day: Ymd, now: Ymd & { min: number }): string[] {
  if (!booking.days.includes(weekday(day))) return []
  const out: string[] = []
  const earliest = keyOf(day) === keyOf(now) ? now.min + booking.notice * 60 : -1
  const dayGap = (Date.UTC(day.y, day.m, day.d) - Date.UTC(now.y, now.m, now.d)) / 864e5
  for (let t = toMin(booking.start); t + booking.minutes <= toMin(booking.end); t += booking.step) {
    if (dayGap * 1440 + t >= now.min + booking.notice * 60 && t > earliest) out.push(toHhmm(t))
  }
  return out
}


/** Tells Ali on his phone that someone booked (ntfy push, no personal details). */
function pingAli(when: string, name: string) {
  if (!booking.notifyTopic) return
  const first = name.split(/\s+/)[0]?.slice(0, 30) || 'Someone'
  // text/plain keeps it a simple request (no preflight); ntfy reads the JSON.
  fetch('https://ntfy.sh/', {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      topic: booking.notifyTopic,
      title: `New ${booking.title.toLowerCase()} booked`,
      message: `${first} picked ${when} on alimohsin.com. The details are in your email.`,
      tags: ['calendar'],
      priority: 5,
    }),
    keepalive: true,
  }).catch(() => {})
}

/** Row height of the wheel in px (same as --row in globals.css) and the turn per row. */
const ROW = 44
const TURN = 20
const RADIUS = ROW / ((TURN * Math.PI) / 180)

/**
 * A time wheel like the iPhone's alarm (Ali, 2026-12-28: the slider was "too
 * basic. think iphone design mindset"). It is a real scroll area, so a flick
 * has the phone's own momentum, and it snaps only to times that are open.
 * Rows are bent round a drum on scroll. Mouse: drag, scroll or click a time.
 */
function TimeWheel({ slots, zone, initial, onPick }: { slots: string[]; zone: string; initial: string | null; onPick: (time: string) => void }) {
  // Starts near 5 pm: after most working days, and in the middle of the open hours.
  const [at, setAt] = useState(() => {
    const goal = initial ? toMin(initial) : 1020
    return slots.reduce((best, t, i) => (Math.abs(toMin(t) - goal) < Math.abs(toMin(slots[best]) - goal) ? i : best), 0)
  })
  const start = useRef(at)
  const drum = useRef<HTMLDivElement>(null)
  const drag = useRef<{ y: number; top: number; moved: boolean } | null>(null)
  const last = slots.length - 1
  const time = slots[Math.min(at, last)]

  useLayoutEffect(() => {
    const el = drum.current
    if (!el) return
    let frame = 0
    const bend = () => {
      frame = 0
      const pos = el.scrollTop / ROW
      for (const [i, row] of [...el.children].entries()) {
        const off = i - pos
        const style = (row.firstElementChild as HTMLElement).style
        const angle = off * TURN
        if (Math.abs(angle) >= 85) {
          style.visibility = 'hidden'
          continue
        }
        const a = (angle * Math.PI) / 180
        style.visibility = ''
        style.opacity = String(Math.max(0.12, 1 - Math.min(1, Math.abs(off)) * 0.45 - Math.max(0, Math.abs(off) - 1) * 0.1))
        style.transform = `translateY(${RADIUS * Math.sin(a) - off * ROW}px) perspective(600px) translateZ(${RADIUS * (Math.cos(a) - 1)}px) rotateX(${-angle}deg)`
      }
      setAt(Math.max(0, Math.min(el.children.length - 1, Math.round(pos))))
    }
    const onScroll = () => {
      frame ||= requestAnimationFrame(bend)
    }
    el.scrollTop = start.current * ROW
    bend()
    el.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      el.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(frame)
    }
  }, [])

  const roll = (to: number) =>
    drum.current?.scrollTo({
      top: Math.max(0, Math.min(last, to)) * ROW,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const to = { ArrowUp: at - 1, ArrowLeft: at - 1, ArrowDown: at + 1, ArrowRight: at + 1, PageUp: at - 4, PageDown: at + 4, Home: 0, End: last }[e.key]
    if (to === undefined) return
    e.preventDefault()
    roll(to)
  }
  // Touch uses the phone's own scroll; only a mouse needs a drag of its own.
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    drag.current = { y: e.clientY, top: e.currentTarget.scrollTop, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    if (Math.abs(e.clientY - d.y) > 4) d.moved = true
    if (!d.moved) return
    e.currentTarget.dataset.drag = ''
    e.currentTarget.scrollTop = d.top - (e.clientY - d.y)
  }
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    drag.current = null
    const el = e.currentTarget
    const box = el.getBoundingClientRect()
    const away = (e.clientY - box.top - box.height / 2) / RADIUS
    const to = d.moved ? Math.round(el.scrollTop / ROW) : at + Math.round((Math.asin(Math.max(-1, Math.min(1, away))) * 180) / Math.PI / TURN)
    roll(to)
    // Snapping comes back once the wheel has settled, so the roll stays smooth.
    if (d.moved) setTimeout(() => delete el.dataset.drag, 350)
  }

  return (
    <div className="wheel">
      <div className="wheel__box">
        <div
          ref={drum}
          className="wheel__drum"
          role="slider"
          tabIndex={0}
          aria-label="Time of the call"
          aria-orientation="vertical"
          aria-valuemin={0}
          aria-valuemax={last}
          aria-valuenow={at}
          aria-valuetext={`${label12(time)} ${zone}`}
          onKeyDown={onKey}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          {slots.map((t) => (
            <div key={t} className="wheel__row">
              <span>
                {label12(t).split(' ')[0]}
                <i>{label12(t).split(' ')[1]}</i>
              </span>
            </div>
          ))}
        </div>
      </div>
      <button type="button" className="bk__send" onClick={() => onPick(time)}>
        Choose {label12(time)} {zone}
      </button>
    </div>
  )
}

export function Booking({ onBack, title = booking.title, titleId }: { onBack?: () => void; title?: string; titleId?: string }) {
  const now = useMemo(() => zoneNow(), [])
  const today: Ymd = { y: now.y, m: now.m, d: now.d }
  const last = addDays(today, booking.horizon)
  const [view, setView] = useState({ y: now.y, m: now.m })
  const [day, setDay] = useState<Ymd | null>(null)
  const [time, setTime] = useState<string | null>(null)
  const [step, setStep] = useState<Step>('date')
  const [remote, setRemote] = useState<Record<string, string[]>>({})
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const live = booking.endpoint !== ''
  // The preview shows the new hours and never writes to Ali's calendar.
  const preview = !!import.meta.env.VITE_PREVIEW
  const timesRef = useRef<HTMLDivElement>(null)

  const slotsFor = (k: Ymd) => (live && remote[keyOf(k)]) || configSlots(k, now)
  const open = (k: Ymd) => keyOf(k) >= keyOf(today) && keyOf(k) <= keyOf(last) && configSlots(k, now).length > 0

  // Real times from Ali's calendar, once a day is chosen.
  useEffect(() => {
    if (!live || preview || !day || remote[keyOf(day)]) return
    const k = keyOf(day)
    fetch(`${booking.endpoint}?date=${k}`)
      .then((r) => r.json())
      .then((j: { slots?: string[] }) => setRemote((prev) => ({ ...prev, [k]: j.slots ?? [] })))
      .catch(() => setRemote((prev) => ({ ...prev, [k]: configSlots(day, now) })))
  }, [day, live, preview, remote, now])

  const first = weekday({ y: view.y, m: view.m, d: 1 })
  const count = new Date(Date.UTC(view.y, view.m + 1, 0)).getUTCDate()
  const cells: (Ymd | null)[] = [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => ({ y: view.y, m: view.m, d: i + 1 }))]
  const canBack = view.y > now.y || (view.y === now.y && view.m > now.m)
  const canNext = view.y < last.y || (view.y === last.y && view.m < last.m)
  const shift = (n: number) => setView(({ y, m }) => ({ y: y + Math.floor((m + n) / 12), m: (((m + n) % 12) + 12) % 12 }))

  const choose = (k: Ymd, e: MouseEvent<HTMLButtonElement>) => {
    setDay(k)
    setTime(null)
    const r = e.currentTarget.getBoundingClientRect()
    getEngine()?.drop(r.left + r.width / 2, r.top + r.height / 2, { count: 3, radius: 0.01, ink: 0.45, interval: 0.12 })
    if (window.matchMedia('(max-width: 40rem)').matches) setTimeout(() => timesRef.current?.focus(), 50)
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!day || !time) return
    const f = new FormData(e.currentTarget)
    const name = String(f.get('name') ?? '').trim()
    const email = String(f.get('email') ?? '').trim()
    const note = String(f.get('note') ?? '').trim()
    const when = `${longDate(day)} at ${label12(time)} ${zoneName(day)}`
    setError('')
    if (preview) {
      setError('This is the preview: nothing was booked.')
      return
    }
    if (!live) {
      pingAli(when, name)
      const body = `Hi Ali,\n\nI would like a ${booking.minutes} minute ${booking.title.toLowerCase()} on ${when}.\n\nName: ${name}\nEmail: ${email}\n\nWhat eats the most time: ${note || '-'}\n`
      window.open(composeHref(`${booking.title}: ${when}`, body), '_blank', 'noopener,noreferrer')
      setStep('sent')
      return
    }
    setBusy(true)
    try {
      const r = await fetch(booking.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ date: keyOf(day), time, name, email, note }),
      })
      const j = (await r.json()) as { ok?: boolean; error?: string }
      if (!j.ok) throw new Error(j.error || 'That time was just taken. Pick another one.')
      pingAli(when, name)
      setStep('sent')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please email instead.')
    } finally {
      setBusy(false)
    }
  }

  const slots = day ? slotsFor(day) : []
  const loading = live && !preview && day && !remote[keyOf(day)]

  return (
    <div className="bk" data-step={step} data-day={day ? '' : undefined}>
      {/* data-content: a click on the card never closes the booking page. */}
      <div className="bk__card" data-content>
        <aside className="bk__info">
          <p className="bk__who">Ali Mohsin</p>
          <h3 className="bk__title" id={titleId}>
            {title}
          </h3>
          <p className="bk__meta">
            {booking.minutes} min · {booking.price} · {booking.timezoneLabel}
          </p>
          {booking.line && <p className="bk__line">{booking.line}</p>}
          {day && (
            <div className="bk__picked">
              <p>{longDate(day)}</p>
              {time && step !== 'date' && <p>{label12(time)} {zoneName(day)}</p>}
            </div>
          )}
          {onBack && (
            <button type="button" className="bk__back" onClick={onBack}>
              <span aria-hidden="true">← </span>Back to site
            </button>
          )}
        </aside>

        {step === 'date' && (
          <div className="bk__pick">
            <div className="cal">
              <div className="cal__head">
                <p className="cal__month" aria-live="polite">
                  {monthName(view.y, view.m)}
                </p>
                <button type="button" className="cal__nav" onClick={() => shift(-1)} disabled={!canBack} aria-label="Previous month">
                  ‹
                </button>
                <button type="button" className="cal__nav" onClick={() => shift(1)} disabled={!canNext} aria-label="Next month">
                  ›
                </button>
              </div>
              <div className="cal__grid" role="grid" aria-label={`Days in ${monthName(view.y, view.m)}`}>
                {WEEK.map((w, i) => (
                  <span key={i} className="cal__dow" aria-hidden="true">
                    {w}
                  </span>
                ))}
                {cells.map((c, i) =>
                  c ? (
                    <button
                      key={i}
                      type="button"
                      className={`cal__day ${day && keyOf(day) === keyOf(c) ? 'is-on' : ''} ${keyOf(c) === keyOf(today) ? 'is-today' : ''}`}
                      disabled={!open(c)}
                      aria-pressed={!!day && keyOf(day) === keyOf(c)}
                      aria-label={longDate(c)}
                      onClick={(e) => choose(c, e)}
                    >
                      {c.d}
                    </button>
                  ) : (
                    <span key={i} aria-hidden="true" />
                  ),
                )}
              </div>
            </div>

            {day && (
              <div className="times" ref={timesRef} tabIndex={-1} aria-live="polite">
                <p className="times__day">{longDate(day)}</p>
                {loading ? (
                  <p className="times__hint">Reading the calendar…</p>
                ) : slots.length === 0 ? (
                  <p className="times__hint">Nothing open. Try another day.</p>
                ) : (
                  <TimeWheel
                    key={keyOf(day)}
                    slots={slots}
                    zone={zoneName(day)}
                    initial={time}
                    onPick={(t) => {
                      setTime(t)
                      setStep('form')
                    }}
                  />
                )}
              </div>
            )}
          </div>
        )}

        {step === 'form' && day && time && (
          <form className="bk__form" onSubmit={submit}>
            <button type="button" className="bk__back bk__change" onClick={() => setStep('date')}>
              <span aria-hidden="true">← </span>Change time
            </button>
            <label className="field">
              <span className="field__label">Name *</span>
              <input name="name" required autoComplete="name" placeholder="Your name" />
            </label>
            <label className="field">
              <span className="field__label">Email *</span>
              <input name="email" type="email" required autoComplete="email" placeholder="you@company.com" />
            </label>
            <label className="field field--wide">
              <span className="field__label">What eats the most time?</span>
              <textarea name="note" rows={3} placeholder="Shifts, orders, follow-ups. Short is fine." />
            </label>
            <button type="submit" className="bk__send" disabled={busy}>
              {busy ? 'Booking…' : live ? 'Book it' : 'Request this time'}
              <span aria-hidden="true"> →</span>
            </button>
            {error && (
              <p className="bk__error" role="alert">
                {error}
              </p>
            )}
          </form>
        )}

        {step === 'sent' && !live && day && time && (
          <div className="bk__done" role="status">
            <p className="bk__done-line">Almost there. Send the email that just opened.</p>
            <button
              type="button"
              className="bk__back bk__change"
              onClick={() => {
                setStep('date')
                setTime(null)
              }}
            >
              Pick another time
            </button>
          </div>
        )}
      </div>

      {step === 'sent' && live && day && time && (
        <dialog
          className="booked-pop"
          ref={(el) => {
            if (el && !el.open) el.showModal()
          }}
          onClose={() => {
            setStep('date')
            setDay(null)
            setTime(null)
            setRemote({})
          }}
          aria-labelledby="booked-title"
        >
          <p className="booked-pop__title" id="booked-title">
            Booked. Check your email.
          </p>
          <p className="booked__note">
            {longDate(day)}, {label12(time)} {zoneName(day)}. Your invite has the Google Meet link.
          </p>
          <form method="dialog">
            <button className="book-form__change">Done</button>
          </form>
        </dialog>
      )}

    </div>
  )
}
