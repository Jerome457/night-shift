import { TriageError } from './errors.js';

export const MS_PER_DAY = 86_400_000;

/**
 * `YYYY-MM-DD`, optionally followed by `THH:mm`, `:ss` and `.sss`.
 * A time must carry a timezone (`Z` or `+HH:MM`); a bare date is midnight UTC.
 */
const ISO_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|([+-])(\d{2}):?(\d{2})))?$/;

function daysInMonth(year: number, month: number): number {
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const lengths = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return lengths[month - 1] as number;
}

function invalidDate(value: string): TriageError {
  return new TriageError(
    'INVALID_DATE',
    `createdAt must be an ISO-8601 date (YYYY-MM-DD) or a date-time with a timezone, got ${JSON.stringify(value)}.`,
  );
}

/**
 * Strictly parses an ISO-8601 date or date-time.
 *
 * Unlike `new Date(string)`, this rejects impossible calendar dates such as
 * `2023-02-29` and never falls back to the host's local timezone.
 *
 * @throws {TriageError} with code `INVALID_DATE`.
 */
export function parseIsoDate(value: string): Date {
  const match = ISO_PATTERN.exec(value);
  if (!match) throw invalidDate(value);

  const [
    ,
    yearText,
    monthText,
    dayText,
    hourText = '00',
    minuteText = '00',
    secondText = '00',
    fractionText,
    zone = 'Z',
    sign = '+',
    offsetHourText = '00',
    offsetMinuteText = '00',
  ] = match;

  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);
  const offsetHour = Number(offsetHourText);
  const offsetMinute = Number(offsetMinuteText);

  if (
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > daysInMonth(year, month) ||
    hour > 23 ||
    minute > 59 ||
    second > 59 ||
    offsetHour > 23 ||
    offsetMinute > 59
  ) {
    throw invalidDate(value);
  }

  // setUTCFullYear (unlike Date.UTC) keeps years 0-99 as written.
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, fractionText ? Number(fractionText.padEnd(3, '0')) : 0);

  const offsetMs = zone === 'Z' ? 0 : (sign === '-' ? -1 : 1) * (offsetHour * 60 + offsetMinute) * 60_000;
  return new Date(date.getTime() - offsetMs);
}

/** Whole days elapsed from `from` to `to`; never negative for `to >= from`. */
export function ageInDays(from: Date, to: Date): number {
  return Math.floor((to.getTime() - from.getTime()) / MS_PER_DAY);
}
