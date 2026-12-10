interface ZonedDateTime {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

const zonedFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: COURSE_TIME_ZONE,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: 'numeric',
  second: 'numeric',
  hourCycle: 'h23'
})

/** Wall-clock date and time of an instant in the course time zone. */
function toCourseTimeZone(date: Date): ZonedDateTime {
  const parts = Object.fromEntries(
    zonedFormat.formatToParts(date).map(part => [part.type, Number(part.value)])
  )
  return {
    year: parts.year!,
    month: parts.month!,
    day: parts.day!,
    hour: parts.hour!,
    minute: parts.minute!,
    second: parts.second!
  }
}

/** Offset of the course time zone from UTC at the given instant, in milliseconds. */
function courseTimeZoneOffsetMs(date: Date): number {
  const { year, month, day, hour, minute, second } = toCourseTimeZone(date)
  const wallClockAsUtc = Date.UTC(year, month - 1, day, hour, minute, second)
  return wallClockAsUtc - Math.floor(date.getTime() / 1000) * 1000
}

/** UTC instant at which the given calendar day starts (00:00:00) in the course time zone. */
function startOfCourseDay(year: number, month: number, day: number): Date {
  const midnightAsUtc = Date.UTC(year, month - 1, day)
  // The offset at the actual start may differ from the one at the first guess if a
  // DST switch lies in between, so evaluate it a second time at the guessed instant.
  const guess = midnightAsUtc - courseTimeZoneOffsetMs(new Date(midnightAsUtc))
  return new Date(midnightAsUtc - courseTimeZoneOffsetMs(new Date(guess)))
}

/** Formats an instant like SQLite's `CURRENT_TIMESTAMP` (`YYYY-MM-DD HH:MM:SS`, UTC). */
function toSqliteTimestamp(date: Date): string {
  return date.toISOString().slice(0, 19).replace('T', ' ')
}

/**
 * Half-open range `[start, end)` of the current calendar day in the course time zone,
 * as UTC timestamps that compare directly against `CURRENT_TIMESTAMP` columns
 * (e.g. `submitted_at >= start AND submitted_at < end`).
 */
export function currentCourseDayRange(now: Date = new Date()): { start: string, end: string } {
  const { year, month, day } = toCourseTimeZone(now)
  return {
    start: toSqliteTimestamp(startOfCourseDay(year, month, day)),
    end: toSqliteTimestamp(startOfCourseDay(year, month, day + 1))
  }
}
