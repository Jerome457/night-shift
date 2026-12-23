import { describe, expect, it } from 'vitest';
import { ageInDays, MS_PER_DAY, parseIsoDate } from '../src/dates.js';
import { TriageError } from '../src/errors.js';

function utc(value: string): string {
  return parseIsoDate(value).toISOString();
}

/** Asserts that `value` is rejected with an INVALID_DATE error that names the value. */
function expectRejected(value: string): void {
  let thrown: unknown;
  try {
    parseIsoDate(value);
  } catch (error) {
    thrown = error;
  }
  expect(thrown).toBeInstanceOf(TriageError);
  expect((thrown as TriageError).code).toBe('INVALID_DATE');
  expect((thrown as TriageError).message).toContain(JSON.stringify(value));
}

describe('parseIsoDate', () => {
  it('reads a bare date as midnight UTC, whatever the host timezone', () => {
    expect(utc('2024-03-05')).toBe('2024-03-05T00:00:00.000Z');
    expect(utc('2024-01-01')).toBe('2024-01-01T00:00:00.000Z');
    expect(utc('2024-12-31')).toBe('2024-12-31T00:00:00.000Z');
  });

  it('returns a Date', () => {
    expect(parseIsoDate('2024-03-05')).toBeInstanceOf(Date);
  });

  it.each([
    ['2024-03-05T10:15:30Z', '2024-03-05T10:15:30.000Z'],
    ['2024-03-05T00:00:00Z', '2024-03-05T00:00:00.000Z'],
    ['2024-03-05T23:59:59Z', '2024-03-05T23:59:59.000Z'],
    ['2024-03-05T10:15Z', '2024-03-05T10:15:00.000Z'],
  ])('reads the UTC date-time %s', (input, expected) => {
    expect(utc(input)).toBe(expected);
  });

  it.each([
    ['.5', '500'],
    ['.05', '050'],
    ['.123', '123'],
    ['.007', '007'],
    ['.000', '000'],
  ])('reads fractional seconds %s as %s milliseconds', (fraction, milliseconds) => {
    expect(utc(`2024-03-05T10:15:30${fraction}Z`)).toBe(`2024-03-05T10:15:30.${milliseconds}Z`);
  });

  it.each([
    ['2024-03-05T10:00:00+00:00', '2024-03-05T10:00:00.000Z'],
    ['2024-03-05T10:00:00-00:00', '2024-03-05T10:00:00.000Z'],
    ['2024-03-05T10:00:00+02:00', '2024-03-05T08:00:00.000Z'],
    ['2024-03-05T10:00:00+0200', '2024-03-05T08:00:00.000Z'],
    ['2024-03-05T10:00:00-05:30', '2024-03-05T15:30:00.000Z'],
    ['2024-03-05T10:00:00+00:59', '2024-03-05T09:01:00.000Z'],
    ['2024-03-05T10:00:00+23:00', '2024-03-04T11:00:00.000Z'],
    ['2024-03-05T01:00:00+02:00', '2024-03-04T23:00:00.000Z'],
    ['2024-03-05T23:00:00-02:00', '2024-03-06T01:00:00.000Z'],
  ])('applies the timezone offset in %s', (input, expected) => {
    expect(utc(input)).toBe(expected);
  });

  it('accepts a leap day only in a leap year', () => {
    expect(utc('2024-02-29')).toBe('2024-02-29T00:00:00.000Z');
    expect(utc('2000-02-29')).toBe('2000-02-29T00:00:00.000Z');
    expect(utc('2400-02-29')).toBe('2400-02-29T00:00:00.000Z');
    expectRejected('2023-02-29');
    expectRejected('1900-02-29');
    expectRejected('2100-02-29');
  });

  it.each(['2024-04-30', '2024-01-31', '2024-12-01', '2024-02-29T12:00:00Z'])(
    'accepts the real calendar date %s',
    (input) => {
      expect(() => parseIsoDate(input)).not.toThrow();
    },
  );

  it.each([
    '2024-00-10',
    '2024-13-01',
    '2024-01-00',
    '2024-01-32',
    '2024-04-31',
    '2024-06-31',
    '2024-09-31',
    '2024-11-31',
  ])('rejects the impossible calendar date %s', (input) => {
    expectRejected(input);
  });

  it.each([
    '2024-03-05T24:00:00Z',
    '2024-03-05T23:60:00Z',
    '2024-03-05T23:59:60Z',
    '2024-03-05T10:00:00+24:00',
    '2024-03-05T10:00:00-24:00',
    '2024-03-05T10:00:00+00:60',
  ])('rejects the out-of-range time field in %s', (input) => {
    expectRejected(input);
  });

  it.each(['2024-03-05T10:15', '2024-03-05T10:15:30', '2024-03-05T10:15:30.123'])(
    'rejects %s because a time without a timezone is ambiguous',
    (input) => {
      expectRejected(input);
    },
  );

  it.each([
    '',
    'yesterday',
    'null',
    '2024/03/05',
    '03/05/2024',
    'March 5, 2024',
    '2024-3-5',
    '24-03-05',
    ' 2024-03-05',
    '2024-03-05 ',
    '2024-03-05T',
    '2024-03-05Z',
    '2024-03-05T10Z',
    '2024-03-05 10:15:30Z',
    '2024-03-05t10:15:30z',
    '2024-03-05T10:15:30 Z',
    '2024-03-05T10:15:30.1234Z',
    '2024-03-05T10:15:30+02',
    '2024-03-05T10:15:30+2:00',
    '2024-03-05T10:15:30+02:0',
  ])('rejects %s as not ISO-8601', (input) => {
    expectRejected(input);
  });

  it('keeps years below 100 as written instead of adding 1900', () => {
    expect(utc('0099-01-01')).toBe('0099-01-01T00:00:00.000Z');
    expect(utc('0000-01-01')).toBe('0000-01-01T00:00:00.000Z');
    expect(parseIsoDate('1999-01-01').getUTCFullYear()).toBe(1999);
    expect(parseIsoDate('2024-03-05T10:15:30+02:00').getUTCFullYear()).toBe(2024);
  });
});

describe('ageInDays', () => {
  const start = new Date('2024-01-01T00:00:00Z');
  const hoursAfter = (hours: number): Date => new Date(start.getTime() + hours * 3_600_000);

  it('is zero for the same instant', () => {
    expect(ageInDays(start, new Date(start))).toBe(0);
  });

  it.each([
    [1, 0],
    [23, 0],
    [24, 1],
    [25, 1],
    [47, 1],
    [48, 2],
    [24 * 89, 89],
    [24 * 90, 90],
    [24 * 365, 365],
  ])('%i hours is %i whole days', (hours, expected) => {
    expect(ageInDays(start, hoursAfter(hours))).toBe(expected);
  });

  it('counts a day as 24 hours', () => {
    expect(MS_PER_DAY).toBe(24 * 60 * 60 * 1000);
    expect(ageInDays(start, new Date(start.getTime() + MS_PER_DAY))).toBe(1);
    expect(ageInDays(start, new Date(start.getTime() + MS_PER_DAY - 1))).toBe(0);
    expect(ageInDays(start, new Date(start.getTime() + 2 * MS_PER_DAY - 1))).toBe(1);
  });
});


it("night-crew: sets the TriageError name", async () => {
  const actual = await new TriageError(JSON.parse("\"INVALID_DATE\""), JSON.parse("\"Invalid date\""));
  expect((actual as any)?.["name"]).toEqual(JSON.parse("\"TriageError\""));
});
