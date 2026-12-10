/**
 * Time zone the course operates in: all dates are displayed in it, and daily
 * submission limits reset at its midnight.
 */
export const COURSE_TIME_ZONE = 'Europe/Berlin'

const UTC_OFFSET_SUFFIX = /(?:Z|[+-]\d{2}:?\d{2})$/i

/**
 * Parses a TIMESTAMP value as stored in the database.
 *
 * - Values with an explicit UTC offset (e.g. deadlines like `2026-11-04T23:59:59+01:00`) are used as-is.
 * - Values without one are SQLite `CURRENT_TIMESTAMP` values (`YYYY-MM-DD HH:MM:SS`), which are always UTC.
 *   Passing those to `new Date()` directly would interpret them in the runtime's local time zone.
 *
 * @throws TypeError if the value is not a valid timestamp.
 */
export function parseDbTimestamp(value: string): Date {
  const trimmed = value.trim()
  const iso = UTC_OFFSET_SUFFIX.test(trimmed) ? trimmed : `${trimmed.replace(' ', 'T')}Z`
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    throw new TypeError(`Invalid database timestamp: "${value}"`)
  }
  return date
}

const dateTimeFormat = new Intl.DateTimeFormat('de-DE', {
  timeZone: COURSE_TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
  timeZoneName: 'short'
})

/**
 * Formats an instant as `dd.mm.yyyy hh:mm:ss tz` in the course time zone,
 * e.g. `04.11.2026 23:59:59 MEZ`. Independent of the runtime's time zone,
 * so server-side and client-side rendering produce identical output.
 */
export function formatDateTime(value: string | Date): string {
  const parts = Object.fromEntries(
    dateTimeFormat.formatToParts(new Date(value)).map(part => [part.type, part.value])
  )
  return `${parts.day}.${parts.month}.${parts.year} ${parts.hour}:${parts.minute}:${parts.second} ${parts.timeZoneName}`
}
