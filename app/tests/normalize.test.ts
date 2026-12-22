import { describe, expect, it } from 'vitest';
import { TriageError } from '../src/errors.js';
import { normalizeIssue } from '../src/normalize.js';

const NOW = new Date('2026-06-15T12:00:00Z');
const BASE = { title: 'Update the footer year', createdAt: '2026-06-15' };

/** Asserts that `input` is rejected with the given error code. */
function expectCode(input: unknown, code: string): TriageError {
  let thrown: unknown;
  try {
    normalizeIssue(input, NOW);
  } catch (error) {
    thrown = error;
  }
  expect(thrown).toBeInstanceOf(TriageError);
  expect((thrown as TriageError).code).toBe(code);
  return thrown as TriageError;
}

describe('normalizeIssue', () => {
  it('trims the title and description and parses the date', () => {
    const issue = normalizeIssue(
      { ...BASE, title: '  Update the footer year  ', description: '\n Steps to reproduce\n' },
      NOW,
    );
    expect(issue.title).toBe('Update the footer year');
    expect(issue.description).toBe('Steps to reproduce');
    expect(issue.labels).toEqual([]);
    expect(issue.createdAt).toBeInstanceOf(Date);
    expect(issue.createdAt.toISOString()).toBe('2026-06-15T00:00:00.000Z');
  });

  it.each([
    ['missing', {}],
    ['undefined', { description: undefined }],
    ['null', { description: null }],
    ['blank', { description: '  \n ' }],
  ])('treats a %s description as empty', (_name, overrides) => {
    expect(normalizeIssue({ ...BASE, ...overrides }, NOW).description).toBe('');
  });

  it.each([
    ['missing', {}],
    ['undefined', { labels: undefined }],
    ['null', { labels: null }],
    ['empty', { labels: [] }],
  ])('treats %s labels as none', (_name, overrides) => {
    expect(normalizeIssue({ ...BASE, ...overrides }, NOW).labels).toEqual([]);
  });

  it('lower-cases, trims and de-duplicates labels, keeping first-seen order', () => {
    const issue = normalizeIssue(
      { ...BASE, labels: [' Bug ', 'regression', 'BUG', 'Regression', 'bug', 'needs-triage'] },
      NOW,
    );
    expect(issue.labels).toEqual(['bug', 'regression', 'needs-triage']);
  });

  it.each([
    ['2026-06-15T12:00:00Z', 0],
    ['2026-06-15T11:59:59Z', 0],
    ['2026-06-15T00:00:00Z', 0],
    ['2026-06-14T12:00:01Z', 0],
    ['2026-06-14T12:00:00Z', 1],
    ['2026-06-05T12:00:00Z', 10],
    ['2026-06-05T12:00:01Z', 9],
    ['2025-06-15T12:00:00Z', 365],
  ])('computes %s as %i days old', (createdAt, ageDays) => {
    expect(normalizeIssue({ ...BASE, createdAt }, NOW).ageDays).toBe(ageDays);
  });

  it.each([null, undefined, 'a title', 42, true, [], [{ title: 'x' }]])(
    'rejects %j as not an object',
    (input) => {
      expectCode(input, 'INVALID_ISSUE');
    },
  );

  it.each([
    ['missing', { title: undefined }],
    ['empty', { title: '' }],
    ['blank', { title: '  \t ' }],
    ['a number', { title: 42 }],
    ['null', { title: null }],
    ['an array', { title: ['title'] }],
    ['an object', { title: { text: 'title' } }],
  ])('rejects a title that is %s', (_name, overrides) => {
    const error = expectCode({ ...BASE, ...overrides }, 'INVALID_TITLE');
    expect(error.message).toBe('Issue title must be a non-empty string.');
  });

  it.each([42, true, ['steps'], { text: 'steps' }])(
    'rejects the non-string description %j',
    (description) => {
      expectCode({ ...BASE, description }, 'INVALID_DESCRIPTION');
    },
  );

  it.each([
    ['a string', 'bug'],
    ['an object', { bug: true }],
    ['a number', 3],
    ['containing a number', ['bug', 1]],
    ['containing null', [null]],
    ['containing an empty string', ['bug', '']],
    ['containing a blank string', ['bug', '  ']],
    ['containing an array', [['bug']]],
  ])('rejects labels that are %s', (_name, labels) => {
    expectCode({ ...BASE, labels }, 'INVALID_LABELS');
  });

  it.each([
    ['missing', { createdAt: undefined }],
    ['null', { createdAt: null }],
    ['a number', { createdAt: 1_781_524_800_000 }],
    ['a Date', { createdAt: new Date('2026-06-15T00:00:00Z') }],
  ])('rejects createdAt when it is %s', (_name, overrides) => {
    expectCode({ ...BASE, ...overrides }, 'INVALID_DATE');
  });

  it('rejects an unparseable createdAt and names the value', () => {
    const error = expectCode({ ...BASE, createdAt: 'yesterday' }, 'INVALID_DATE');
    expect(error.message).toContain('"yesterday"');
  });

  it('accepts a creation time equal to the reference time', () => {
    expect(normalizeIssue({ ...BASE, createdAt: '2026-06-15T12:00:00Z' }, NOW).ageDays).toBe(0);
  });

  it('rejects a creation time one millisecond after the reference time', () => {
    const error = expectCode({ ...BASE, createdAt: '2026-06-15T12:00:00.001Z' }, 'FUTURE_DATE');
    expect(error.message).toBe(
      'createdAt 2026-06-15T12:00:00.001Z is later than the reference time 2026-06-15T12:00:00.000Z.',
    );
  });

  it('rejects a date-only createdAt that is after the reference time', () => {
    expectCode({ ...BASE, createdAt: '2026-06-16' }, 'FUTURE_DATE');
  });
});


it("night-crew: rejects an array createdAt even when it coerces to a valid ISO date", async () => {
  let didThrow = false;
  let error: unknown;
  try { await normalizeIssue(JSON.parse("{\"title\":\"Update the footer year\",\"createdAt\":[\"2026-06-15\"]}"), new Date("2026-06-15T12:00:00Z")); } catch (caught) { didThrow = true; error = caught; }
  expect(didThrow).toBe(true);
  expect((error as any)?.["message"]).toEqual(JSON.parse("\"createdAt must be an ISO-8601 date or date-time string.\""));
});
