/**
 * Booking backend for alimohsin.com (Google Apps Script web app).
 * Deploy it from aliugcmohsin@gmail.com (Ali, 2026-12-11): every call is an
 * event on that calendar, with a Google Meet link, invites to the guest and to
 * Ali's main address (accept / decline there), an email to Ali, and a phone push.
 *
 * GET  ?date=YYYY-MM-DD  -> { slots: ["10:00", ...] }  free times, Eastern Time
 * POST text/plain JSON {date, time, name, email, note} -> { ok: true, meet } or { ok: false, error }
 *
 * Needs: Services > Google Calendar API (advanced service, id "Calendar") for the Meet link.
 * Keep CONFIG in step with `booking` in src/data/portfolio.ts.
 * Script properties (Project Settings > Script properties), optional:
 *   NTFY_TOPIC  ntfy topic for the phone push (kept here, not in the public site)
 */
const CONFIG = {
  calendarId: 'primary', // the account that deploys = aliugcmohsin@gmail.com
  alsoInvite: ['alimohsin05@gmail.com'], // Ali's main calendar gets an invite to accept or decline
  notifyEmails: ['aliugcmohsin@gmail.com', 'alimohsin05@gmail.com'],
  timezone: 'America/New_York',
  title: 'Intro call',
  minutes: 15,
  days: [1, 2, 3, 4, 5], // 0 = Sunday
  start: '10:00',
  end: '17:00',
  step: 30,
  horizon: 45, // days ahead
  notice: 12, // hours
  buffer: 10, // minutes kept free around other events
}

function doGet(e) {
  const date = String((e && e.parameter && e.parameter.date) || '')
  if (e && e.parameter && e.parameter.ping) return json({ ok: true })
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return json({ slots: [] })
  return json({ slots: freeSlots(date) })
}

function doPost(e) {
  const lock = LockService.getScriptLock()
  lock.waitLock(10000)
  let b = {}
  try {
    b = JSON.parse((e && e.postData && e.postData.contents) || '{}')
    const name = clean(b.name, 80)
    const email = clean(b.email, 120)
    const note = clean(b.note, 600)
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ ok: false, error: 'Add your name and a real email.' })
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.date) || freeSlots(b.date).indexOf(b.time) < 0) {
      return json({ ok: false, error: 'That time was just taken. Pick another one.' })
    }
    const start = at(b.date, b.time)
    const end = new Date(start.getTime() + CONFIG.minutes * 60000)
    const description = `Booked on alimohsin.com\n\nName: ${name}\nEmail: ${email}\n\nWhat we are making: ${note || '-'}`
    const event = Calendar.Events.insert(
      {
        summary: `${CONFIG.title}: ${name} x Ali Mohsin`,
        description: description,
        start: { dateTime: start.toISOString(), timeZone: CONFIG.timezone },
        end: { dateTime: end.toISOString(), timeZone: CONFIG.timezone },
        attendees: [{ email: email, displayName: name }].concat(CONFIG.alsoInvite.map((a) => ({ email: a }))),
        conferenceData: { createRequest: { requestId: Utilities.getUuid(), conferenceSolutionKey: { type: 'hangoutsMeet' } } },
        reminders: { useDefault: false, overrides: [{ method: 'email', minutes: 60 }, { method: 'popup', minutes: 10 }] },
      },
      CONFIG.calendarId,
      { conferenceDataVersion: 1, sendUpdates: 'all' },
    )
    const meet = event.hangoutLink || ''
    const when = Utilities.formatDate(start, CONFIG.timezone, "EEE, MMM d 'at' h:mm a") + ' ET'
    notify(`New ${CONFIG.title.toLowerCase()}: ${name}, ${when}`, `${description}\n\nGoogle Meet: ${meet}\nCalendar: ${event.htmlLink}`)
    return json({ ok: true, meet: meet })
  } catch (err) {
    // Never lose a booking: tell Ali even when the calendar step fails.
    try {
      notify('Booking FAILED, reply by hand', `${String(err)}\n\n${JSON.stringify(b)}`)
    } catch (ignored) {}
    return json({ ok: false, error: 'Something went wrong. Email me instead.' })
  } finally {
    lock.releaseLock()
  }
}

/** Email to Ali's inboxes and a push to his phone. */
function notify(subject, body) {
  CONFIG.notifyEmails.forEach((to) => MailApp.sendEmail(to, subject, body))
  const topic = PropertiesService.getScriptProperties().getProperty('NTFY_TOPIC')
  if (topic) {
    UrlFetchApp.fetch('https://ntfy.sh/', {
      method: 'post',
      contentType: 'text/plain',
      payload: JSON.stringify({ topic: topic, title: subject, message: body.slice(0, 1000), tags: ['calendar'], priority: 5 }),
      muteHttpExceptions: true,
    })
  }
}

function freeSlots(date) {
  const day = at(date, '12:00')
  const weekday = Number(Utilities.formatDate(day, CONFIG.timezone, 'u')) % 7
  if (CONFIG.days.indexOf(weekday) < 0) return []
  const now = Date.now()
  if (day.getTime() - now > (CONFIG.horizon + 1) * 864e5) return []
  const cal = CalendarApp.getCalendarById(CONFIG.calendarId) || CalendarApp.getDefaultCalendar()
  const busy = cal
    .getEvents(at(date, '00:00'), at(date, '23:59'))
    .filter((ev) => ev.getTransparency() !== CalendarApp.EventTransparency.TRANSPARENT)
    .map((ev) => [ev.getStartTime().getTime() - CONFIG.buffer * 60000, ev.getEndTime().getTime() + CONFIG.buffer * 60000])
  const out = []
  for (let t = toMin(CONFIG.start); t + CONFIG.minutes <= toMin(CONFIG.end); t += CONFIG.step) {
    const hhmm = pad(Math.floor(t / 60)) + ':' + pad(t % 60)
    const s = at(date, hhmm).getTime()
    const e = s + CONFIG.minutes * 60000
    if (s < now + CONFIG.notice * 3600000) continue
    if (busy.some((b) => s < b[1] && e > b[0])) continue
    out.push(hhmm)
  }
  return out
}

/** A wall-clock time in CONFIG.timezone as a Date. */
function at(date, hhmm) {
  const guess = new Date(date + 'T' + hhmm + ':00Z')
  const offset = Utilities.formatDate(guess, CONFIG.timezone, 'XXX') // e.g. -05:00
  return new Date(date + 'T' + hhmm + ':00' + offset)
}

/** Run once from the editor to grant access and test email + push. */
function testNotify() {
  notify('Test: booking alerts work', 'This is a test from the alimohsin.com booking backend.')
}

function toMin(hhmm) { const p = hhmm.split(':'); return +p[0] * 60 + +p[1] }
function pad(n) { return (n < 10 ? '0' : '') + n }
function clean(v, max) { return String(v || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max) }
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON) }
