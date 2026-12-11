import { useEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent } from 'react'
import { booking } from '../data/portfolio'
import { getEngine } from '../gl/store'
import { composeHref } from '../lib/links'

/**
 * Book an intro call (Ali, 2026-12-05, after amanzeb.com/book). It is drawn
 * on the paper like the rest of the page, not as a card: plain numerals, an
 * ink ring round the chosen day, times as a list of words, fields as lines.
 * Choosing a day lets a drop of ink fall on the water under it.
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

/** One stroke round the chosen day, like a brush circling it. */
function InkRing() {
  return (
    <svg className="cal__ring" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path d="M38.5 12.5C33.6 6.9 24.2 5.2 16.9 8.6 9.1 12.2 5.4 21.1 7.9 29.3c2.6 8.4 11.4 13.2 19.9 11.4 8.9-1.9 14.6-10.4 13.1-19.2-.7-4-2.6-7.4-5.6-9.9" />
    </svg>
  )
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

export function Booking() {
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
  const timesRef = useRef<HTMLDivElement>(null)

  const slotsFor = (k: Ymd) => (live && remote[keyOf(k)]) || configSlots(k, now)
  const open = (k: Ymd) => keyOf(k) >= keyOf(today) && keyOf(k) <= keyOf(last) && configSlots(k, now).length > 0

  // Real times from Ali's calendar, once a day is chosen.
  useEffect(() => {
    if (!live || !day || remote[keyOf(day)]) return
    const k = keyOf(day)
    fetch(`${booking.endpoint}?date=${k}`)
      .then((r) => r.json())
      .then((j: { slots?: string[] }) => setRemote((prev) => ({ ...prev, [k]: j.slots ?? [] })))
      .catch(() => setRemote((prev) => ({ ...prev, [k]: configSlots(day, now) })))
  }, [day, live, remote, now])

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
    const when = `${longDate(day)} at ${label12(time)} ET`
    setError('')
    if (!live) {
      pingAli(when, name)
      const body = `Hi Ali,\n\nI would like a ${booking.minutes} minute ${booking.title.toLowerCase()} on ${when}.\n\nName: ${name}\nEmail: ${email}\n\nWhat we are making: ${note || '-'}\n`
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
      setError(err instanceof Error ? err.message : 'Something went wrong. Email me instead.')
    } finally {
      setBusy(false)
    }
  }

  const slots = day ? slotsFor(day) : []
  const loading = live && day && !remote[keyOf(day)]

  return (
    <div className="booking">
      <div className="booking__about">
        <p className="booking__kicker">
          {booking.title} · {booking.minutes} min · {booking.price} · {booking.timezoneLabel}
        </p>
        <p className="booking__line">{booking.line}</p>
      </div>

      {step === 'date' && (
        <div className="booking__pick">
          <div className="cal">
            <div className="cal__head">
              <p className="cal__month" aria-live="polite">
                {monthName(view.y, view.m)}
              </p>
              <button type="button" className="cal__nav" onClick={() => shift(-1)} disabled={!canBack} aria-label="Previous month">
                ←
              </button>
              <button type="button" className="cal__nav" onClick={() => shift(1)} disabled={!canNext} aria-label="Next month">
                →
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
                    <span>{c.d}</span>
                    {day && keyOf(day) === keyOf(c) && <InkRing />}
                  </button>
                ) : (
                  <span key={i} aria-hidden="true" />
                ),
              )}
            </div>
          </div>

          <div className="times" ref={timesRef} tabIndex={-1} aria-live="polite">
            {!day ? (
              <p className="times__hint">Pick a day.</p>
            ) : (
              <>
                <p className="times__day">{longDate(day)}</p>
                {loading ? (
                  <p className="times__hint">Reading my calendar…</p>
                ) : slots.length === 0 ? (
                  <p className="times__hint">Nothing open. Try another day.</p>
                ) : (
                  <ul className="times__list">
                    {slots.map((t) => (
                      <li key={t}>
                        <button
                          type="button"
                          className="times__slot"
                          onClick={() => {
                            setTime(t)
                            setStep('form')
                          }}
                        >
                          {label12(t)}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {step === 'form' && day && time && (
        <form className="book-form" onSubmit={submit}>
          <p className="book-form__when">
            {longDate(day)}, {label12(time)} <span>ET</span>
            <button type="button" className="book-form__change" onClick={() => setStep('date')}>
              Change
            </button>
          </p>
          <label className="field">
            <span className="field__label">Name</span>
            <input name="name" required autoComplete="name" placeholder="Your name" />
          </label>
          <label className="field">
            <span className="field__label">Email</span>
            <input name="email" type="email" required autoComplete="email" placeholder="you@company.com" />
          </label>
          <label className="field field--wide">
            <span className="field__label">What are we making?</span>
            <textarea name="note" rows={2} placeholder="A product, a launch, a video. Short is fine." />
          </label>
          <button type="submit" className="book-form__send" disabled={busy}>
            {busy ? 'Booking…' : live ? 'Book it' : 'Request this time'}
            <span aria-hidden="true"> →</span>
          </button>
          {error && (
            <p className="book-form__error" role="alert">
              {error}
            </p>
          )}
        </form>
      )}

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
            {longDate(day)}, {label12(time)} ET. Your invite has the Google Meet link.
          </p>
          <form method="dialog">
            <button className="book-form__change">Done</button>
          </form>
        </dialog>
      )}

      {step === 'sent' && !live && day && time && (
        <div className="booked" role="status">
          <InkRing />
          <p className="booked__line">
            Almost there. {longDate(day)}, {label12(time)} ET.
          </p>
          <p className="booked__note">
            Send the email that just opened. I will confirm the time.
          </p>
          <button
            type="button"
            className="book-form__change"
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
  )
}
