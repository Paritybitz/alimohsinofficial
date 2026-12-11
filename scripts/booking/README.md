# Booking backend (Google Apps Script)

The calendar on the Contact section works in two modes:
- `booking.endpoint` empty (now): the visitor picks a time, and the site opens a pre-filled email to Ali.
- `booking.endpoint` set: the site reads free times from Ali's Google Calendar and books the call directly (event + invite to the guest).

## Deploy (Ali does this once, in his own Google account, free)
1. Open https://script.google.com and make a new project named "alimohsin booking".
2. Paste `Code.gs` into the editor. Save.
3. Deploy > New deployment > type "Web app". Execute as: Me. Who has access: Anyone.
4. Approve the Calendar permission (Google asks once).
5. Copy the web app URL (ends in `/exec`).
6. Put it in `src/data/portfolio.ts` as `booking.endpoint`, commit, push.

## Check
- Open `<url>?date=<a weekday next week>` in a browser. Expect `{"slots":["10:00",...]}` without times that clash with events.
- Book one test call on the site with your own email. Expect an event in Google Calendar and an invite email. Delete the test event.

## Notes
- Phone push: the site sends it (`booking.notifyTopic`). Leave the script property `NTFY_TOPIC` unset: calls from Apps Script to ntfy.sh hang for over a minute (seen 2026-12-11) and would freeze the visitor's booking.
- Keep `CONFIG` in `Code.gs` the same as `booking` in `src/data/portfolio.ts` (days, hours, step, notice, horizon).
- A change to `Code.gs` needs Deploy > Manage deployments > edit > New version, or the old code keeps running.
- Events marked "Free" in Google Calendar do not block times. `buffer` keeps 10 min free around other events.
