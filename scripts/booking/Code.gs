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
  days: [0, 1, 2, 3, 4, 5, 6], // 0 = Sunday
  start: '08:00',
  end: '22:00',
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
    const description = `Booked on alimohsin.com\n\nName: ${name}\nEmail: ${email}\n\nWhat eats the most time: ${note || '-'}`
    const event = Calendar.Events.insert(
      {
        summary: `${CONFIG.title}: ${name} x Ali Mohsin`,
        description: description,
        start: { dateTime: start.toISOString(), timeZone: CONFIG.timezone },
        end: { dateTime: end.toISOString(), timeZone: CONFIG.timezone },
        attendees: [{ email: email, displayName: name, responseStatus: 'accepted' }].concat(CONFIG.alsoInvite.map((a) => ({ email: a }))),
        conferenceData: { createRequest: { requestId: Utilities.getUuid(), conferenceSolutionKey: { type: 'hangoutsMeet' } } },
        reminders: { useDefault: false, overrides: [{ method: 'email', minutes: 60 }, { method: 'popup', minutes: 10 }] },
      },
      CONFIG.calendarId,
      { conferenceDataVersion: 1, sendUpdates: 'all' },
    )
    const meet = event.hangoutLink || ''
    const when = Utilities.formatDate(start, CONFIG.timezone, "EEE, MMM d 'at' h:mm a") + ' ET'
    try {
      sendConfirmation(email, name, start, meet)
    } catch (mailErr) {
      console.error(mailErr) // the Google invite is already out
    }
    notify(`New ${CONFIG.title.toLowerCase()}: ${name}, ${when}`, `${description}\n\nGoogle Meet: ${meet}\nCalendar: ${event.htmlLink}`)
    return json({ ok: true, meet: meet })
  } catch (err) {
    // Never lose a booking: tell Ali even when the calendar step fails.
    try {
      notify('Booking FAILED, reply by hand', `${String(err)}\n\n${JSON.stringify(b)}`)
    } catch (ignored) {}
    return json({ ok: false, error: 'Something went wrong. Please email instead.' })
  } finally {
    lock.releaseLock()
  }
}

/** The guest's confirmation, in the look of alimohsin.com. */
function sendConfirmation(to, name, start, meet) {
  const first = name.split(/\s+/)[0]
  const day = Utilities.formatDate(start, CONFIG.timezone, 'EEEE, MMMM d')
  const time = Utilities.formatDate(start, CONFIG.timezone, 'h:mm a') + ' ET'
  const subject = `Booked: ${CONFIG.title.toLowerCase()} on ${day} at ${time}`
  const text = `Hi ${first},\n\nYour ${CONFIG.title.toLowerCase()} is booked.\n\nWhen: ${day}, ${time}\nLength: ${CONFIG.minutes} minutes\nGoogle Meet: ${meet}\n\nNeed a different time? Reply to this email.\n\nAli Mohsin\nalimohsin.com`
  MailApp.sendEmail({ to: to, subject: subject, body: text, htmlBody: confirmationHtml(first, day, time, meet), name: 'Ali Mohsin' })
}

function confirmationHtml(first, day, time, meet) {
  const serif = "font-family:Georgia,'Times New Roman',serif;color:#0b0b0a"
  const sans = 'font-family:Helvetica,Arial,sans-serif;color:#0b0b0a;font-size:15px;line-height:1.6'
  const button = meet
    ? `<p style="margin:28px 0"><a href="${escapeHtml(meet)}" style="background:#0b0b0a;color:#f3f0e6;text-decoration:none;padding:13px 24px;display:inline-block;font-family:Helvetica,Arial,sans-serif;font-size:15px">Join Google Meet</a></p>`
    : ''
  return `<div style="background:#f3f0e6;padding:32px 16px">
<div style="max-width:480px;margin:0 auto">
<p style="${serif};font-size:20px;margin:0 0 6px">Ali Mohsin</p>
<div style="width:40px;height:3px;background:#c8231e;margin:0 0 32px"></div>
<h1 style="${serif};font-weight:normal;font-size:30px;line-height:1.2;margin:0 0 18px">You're booked.</h1>
<p style="${sans};margin:0 0 24px">Hi ${escapeHtml(first)}, thanks for setting up a call. I'm looking forward to it.</p>
<div style="border-top:1px solid #0b0b0a;border-bottom:1px solid #0b0b0a;padding:18px 0">
<p style="${serif};font-size:21px;margin:0">${day}</p>
<p style="${sans};margin:4px 0 0">${time} &middot; ${CONFIG.minutes} minutes &middot; Google Meet</p>
</div>
${button}
<p style="${sans};margin:0 0 32px">Need a different time? Just reply to this email.</p>
<p style="${sans};margin:0">Ali<br><a href="https://alimohsin.com" style="color:#c8231e;text-decoration:none">alimohsin.com</a></p>
</div></div>`
}

function escapeHtml(v) {
  return String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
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
