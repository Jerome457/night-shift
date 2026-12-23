import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MS_PER_DAY,
  priorityFromScore,
  SCORE_THRESHOLDS,
  triageIssue,
  triageIssues,
  TriageError,
  type IssueInput,
  type Priority,
  type TriageOptions,
  type TriageResult,
} from '../src/index.js';

const NOW = '2026-06-15T12:00:00Z';
/** Three hours before NOW, so nothing is stale. */
const FRESH = '2026-06-15T09:00:00Z';
const BAND = 'medium from 2, high from 3, critical from 5';

function daysBefore(days: number): string {
  return new Date(Date.parse(NOW) - days * MS_PER_DAY).toISOString();
}

function triage(
  overrides: Partial<IssueInput> = {},
  options: TriageOptions = { now: NOW },
): TriageResult {
  return triageIssue({ title: 'Update the footer year', createdAt: FRESH, ...overrides }, options);
}

function expectTriageError(run: () => unknown, code: string): void {
  let thrown: unknown;
  try {
    run();
  } catch (error) {
    thrown = error;
  }
  expect(thrown).toBeInstanceOf(TriageError);
  expect((thrown as TriageError).code).toBe(code);
}

afterEach(() => {
  vi.useRealTimers();
});

describe('input validation', () => {
  it.each([
    ['a blank title', { title: '  ', createdAt: FRESH }, 'INVALID_TITLE'],
    ['a missing title', { title: undefined, createdAt: FRESH }, 'INVALID_TITLE'],
    ['a non-string description', { description: 7, createdAt: FRESH }, 'INVALID_DESCRIPTION'],
    ['labels that are not an array', { labels: 'bug', createdAt: FRESH }, 'INVALID_LABELS'],
    ['a blank label', { labels: ['bug', ' '], createdAt: FRESH }, 'INVALID_LABELS'],
    ['an unparseable date', { createdAt: '2026-13-01' }, 'INVALID_DATE'],
    ['a date without a timezone', { createdAt: '2026-06-15T09:00:00' }, 'INVALID_DATE'],
    ['a date after the reference time', { createdAt: '2026-06-15T12:00:01Z' }, 'FUTURE_DATE'],
  ])('rejects %s', (_name, overrides, code) => {
    expectTriageError(() => triage(overrides as Partial<IssueInput>), code);
  });

  it.each([
    ['an unparseable string', 'yesterday'],
    ['a string without a timezone', '2026-06-15T12:00:00'],
    ['an invalid Date', new Date('nope')],
    ['a number', 1_781_524_800_000],
    ['null', null],
  ])('rejects a reference time that is %s', (_name, now) => {
    expectTriageError(() => triage({}, { now: now as Date | string }), 'INVALID_OPTIONS');
  });

  it.each([[-1], [Number.NaN], [Number.POSITIVE_INFINITY], ['30'], [null]])(
    'rejects staleDays %j',
    (staleDays) => {
      expectTriageError(() => triage({}, { now: NOW, staleDays: staleDays as number }), 'INVALID_OPTIONS');
    },
  );

  it('accepts a reference time as a Date or an ISO string', () => {
    const fromDate = triage({ title: 'Cannot save' }, { now: new Date(NOW) });
    const fromString = triage({ title: 'Cannot save' }, { now: NOW });
    expect(fromDate).toEqual(fromString);
    expect(fromDate.priority).toBe('medium');
  });

  it('defaults to the current time and 90 stale days', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(NOW));

    const justFresh = triageIssue({ title: 'Cannot save', createdAt: daysBefore(89) });
    const justStale = triageIssue({ title: 'Cannot save', createdAt: daysBefore(90) });

    expect(justFresh).toMatchObject({ ageDays: 89, priority: 'medium' });
    expect(justStale).toMatchObject({ ageDays: 90, priority: 'low' });
    expect(justStale.reasons[2]).toBe('Open for 90 days (stale at 90): lowered from medium to low.');
    expectTriageError(
      () => triageIssue({ title: 'Cannot save', createdAt: '2026-06-15T12:00:01Z' }),
      'FUTURE_DATE',
    );
  });
});

describe('priorityFromScore', () => {
  it('uses the documented thresholds', () => {
    expect(SCORE_THRESHOLDS).toEqual({ medium: 2, high: 3, critical: 5 });
  });

  it.each([
    [-3, 'low'],
    [0, 'low'],
    [1, 'low'],
    [2, 'medium'],
    [3, 'high'],
    [4, 'high'],
    [5, 'critical'],
    [99, 'critical'],
  ])('maps a score of %i to %s', (score, expected) => {
    expect(priorityFromScore(score)).toBe(expected);
  });
});

describe('text signals', () => {
  it('defaults to low when nothing suggests impact', () => {
    const result = triage();
    expect(result).toEqual({
      priority: 'low',
      score: 0,
      ageDays: 0,
      reasons: ['No impact signals found (score 0); defaulting to low.'],
      explanation: 'Suggested priority: low. No impact signals found (score 0); defaulting to low.',
    });
  });

  it.each<{ text: string; weight: number; priority: Priority; reason: string }>([
    {
      text: 'The API is down',
      weight: 4,
      priority: 'high',
      reason: 'Service outage ("down" in title) adds 4.',
    },
    {
      text: 'Complete outage since 09:00',
      weight: 4,
      priority: 'high',
      reason: 'Service outage ("outage" in title) adds 4.',
    },
    {
      text: 'Service unavailable for all users',
      weight: 4,
      priority: 'high',
      reason: 'Service outage ("unavailable" in title) adds 4.',
    },
    {
      text: 'Host unreachable',
      weight: 4,
      priority: 'high',
      reason: 'Service outage ("unreachable" in title) adds 4.',
    },
    {
      text: 'Data loss after the migration',
      weight: 4,
      priority: 'high',
      reason: 'Data loss or corruption ("data loss" in title) adds 4.',
    },
    {
      text: 'Attachments come out corrupted',
      weight: 4,
      priority: 'high',
      reason: 'Data loss or corruption ("corrupted" in title) adds 4.',
    },
    {
      text: 'App crashes on launch',
      weight: 3,
      priority: 'high',
      reason: 'Crash ("crashes" in title) adds 3.',
    },
    {
      text: 'The desktop client keeps crashing',
      weight: 3,
      priority: 'high',
      reason: 'Crash ("crashing" in title) adds 3.',
    },
    {
      text: 'Cannot export the report',
      weight: 2,
      priority: 'medium',
      reason: 'Blocking failure ("cannot" in title) adds 2.',
    },
    {
      text: "Can't log in",
      weight: 2,
      priority: 'medium',
      reason: 'Blocking failure ("can\'t" in title) adds 2.',
    },
    {
      text: 'The upload fails every time',
      weight: 2,
      priority: 'medium',
      reason: 'Blocking failure ("fails" in title) adds 2.',
    },
    {
      text: 'Need this ASAP',
      weight: 1,
      priority: 'low',
      reason: 'Explicit urgency ("asap" in title) adds 1.',
    },
    {
      text: 'Happens in production',
      weight: 1,
      priority: 'low',
      reason: 'Production or customer impact ("production" in title) adds 1.',
    },
  ])('scores "$text" as $weight ($priority)', ({ text, weight, priority, reason }) => {
    const result = triage({ title: text });
    expect(result.score).toBe(weight);
    expect(result.priority).toBe(priority);
    expect(result.reasons[0]).toBe(reason);
  });

  it('finds signals in the description', () => {
    const result = triage({ description: 'The export fails for every customer.' });
    expect(result.score).toBe(3);
    expect(result.reasons[0]).toBe('Blocking failure ("fails" in description) adds 2.');
    expect(result.reasons[1]).toBe('Production or customer impact ("customer" in description) adds 1.');
  });

  it('counts a signal once, however often it is repeated', () => {
    const result = triage({
      title: 'The API is down. It went down again.',
      description: 'Full outage: the service is unavailable and the host is unreachable.',
    });
    expect(result.score).toBe(4);
    expect(result.priority).toBe('high');
    expect(result.reasons).toEqual([
      'Service outage ("down" in title) adds 4.',
      `Score 4 is in the high band (${BAND}).`,
    ]);
  });

  it('counts a signal found in both fields once, and reports the title', () => {
    const result = triage({ title: 'API is down', description: 'The API went down again.' });
    expect(result.score).toBe(4);
    expect(result.reasons[0]).toBe('Service outage ("down" in title) adds 4.');
    expect(result.reasons).toHaveLength(2);
  });

  it('adds up distinct signals', () => {
    const result = triage({ title: 'API is down', description: 'Customers cannot log in.' });
    expect(result.score).toBe(7);
    expect(result.priority).toBe('critical');
    expect(result.reasons).toEqual([
      'Service outage ("down" in title) adds 4.',
      'Blocking failure ("cannot" in description) adds 2.',
      'Production or customer impact ("customers" in description) adds 1.',
      `Score 7 is in the critical band (${BAND}).`,
    ]);
  });

  it.each(['Download progress bar is stuck', 'The countdown timer drifts', 'A crashed drone icon'])(
    'matches whole words only, so "%s" scores nothing',
    (title) => {
      expect(triage({ title }).score).toBe(0);
    },
  );

  it('still finds the other signals in a title with partial words', () => {
    expect(triage({ title: 'Download fails for everyone' })).toMatchObject({
      score: 2,
      priority: 'medium',
    });
  });

  it.each([
    ['Need this ASAP', [], 1, 'low'],
    ['Cannot save', [], 2, 'medium'],
    ['App crashes on launch', [], 3, 'high'],
    ['API is down', [], 4, 'high'],
    ['API is down', ['bug'], 5, 'critical'],
    ['API is down', ['bug', 'regression'], 6, 'critical'],
  ])('maps "%s" with labels %j to a score of %i (%s)', (title, labels, score, priority) => {
    expect(triage({ title, labels })).toMatchObject({ score, priority });
  });

  it('explains why a positive score stays low', () => {
    expect(triage({ title: 'Need this ASAP' }).reasons[1]).toBe(
      'Score 1 is below the medium threshold of 2.',
    );
  });
});

describe('labels', () => {
  it('adds the weight of each known label once', () => {
    const result = triage({ labels: ['bug', 'regression'] });
    expect(result).toMatchObject({ score: 2, priority: 'medium' });
    expect(result.reasons.slice(0, 2)).toEqual([
      'Label "bug" adds 1.',
      'Label "regression" adds 1.',
    ]);
  });

  it('matches labels regardless of case, spacing and repetition', () => {
    const result = triage({ labels: ['Bug', ' bug ', 'BUG'] });
    expect(result.score).toBe(1);
    expect(result.reasons[0]).toBe('Label "bug" adds 1.');
  });

  it('subtracts for low-priority labels', () => {
    const result = triage({ title: 'Cannot save', labels: ['minor', 'typo'] });
    expect(result).toMatchObject({ score: 0, priority: 'low' });
    expect(result.reasons).toEqual([
      'Blocking failure ("cannot" in title) adds 2.',
      'Label "minor" subtracts 1.',
      'Label "typo" subtracts 1.',
      'No impact signals found (score 0); defaulting to low.',
    ]);
  });

  it('can push the score below zero', () => {
    const result = triage({ labels: ['typo', 'docs'] });
    expect(result).toMatchObject({ score: -2, priority: 'low' });
    expect(result.reasons[2]).toBe('No impact signals found (score -2); defaulting to low.');
  });

  it('ignores unknown labels', () => {
    const result = triage({ labels: ['enhancement', 'needs-triage'] });
    expect(result.score).toBe(0);
    expect(result.reasons).toEqual(['No impact signals found (score 0); defaulting to low.']);
  });

  it('combines labels with text signals', () => {
    expect(triage({ title: 'Cannot save', labels: ['bug'] })).toMatchObject({
      score: 3,
      priority: 'high',
    });
  });
});

describe('priority label floors', () => {
  it.each<[string, Priority]>([
    ['p0', 'critical'],
    ['sev0', 'critical'],
    ['blocker', 'critical'],
    ['critical', 'critical'],
    ['p1', 'high'],
    ['sev1', 'high'],
    ['high', 'high'],
    ['p2', 'medium'],
    ['sev2', 'medium'],
    ['medium', 'medium'],
  ])('priority label %s lifts a quiet issue to %s', (label, priority) => {
    const result = triage({ labels: [label] });
    expect(result.priority).toBe(priority);
    expect(result.score).toBe(0);
    expect(result.reasons).toEqual([
      'No impact signals found (score 0); defaulting to low.',
      `Priority label "${label}" sets a floor of ${priority}.`,
    ]);
  });

  it('uses the most urgent floor when priority labels conflict', () => {
    const result = triage({ labels: ['p1', 'p0', 'p2'] });
    expect(result.priority).toBe('critical');
    expect(result.reasons[1]).toBe('Priority label "p0" sets a floor of critical.');
  });

  it('keeps a band that is already above the floor', () => {
    const result = triage({ title: 'App crashes on launch', labels: ['p2'] });
    expect(result).toMatchObject({ score: 3, priority: 'high' });
    expect(result.reasons).toHaveLength(2);
  });

  it('applies the floor after the workaround and staleness rules', () => {
    const result = triage({
      title: 'App crashes on launch',
      description: 'Workaround: export as CSV.',
      labels: ['p1'],
      createdAt: daysBefore(120),
    });
    expect(result.priority).toBe('high');
    expect(result.reasons).toEqual([
      'Crash ("crashes" in title) adds 3.',
      `Score 3 is in the high band (${BAND}).`,
      'Workaround available ("workaround" in description): lowered from high to medium.',
      'Open for 120 days (stale at 90): lowered from medium to low.',
      'Priority label "p1" sets a floor of high.',
    ]);
  });

  it('treats p3 and p4 as hints rather than floors', () => {
    expect(triage({ title: 'Cannot save', labels: ['p3'] })).toMatchObject({
      score: 1,
      priority: 'low',
    });
    expect(triage({ title: 'API is down', labels: ['p4'] })).toMatchObject({
      score: 3,
      priority: 'high',
    });
  });
});

describe('workarounds', () => {
  it('lowers the band by one level', () => {
    const result = triage({
      title: 'App crashes on launch',
      description: 'Workaround: start with --safe.',
    });
    expect(result).toMatchObject({ score: 3, priority: 'medium' });
    expect(result.reasons[2]).toBe(
      'Workaround available ("workaround" in description): lowered from high to medium.',
    );
  });

  it('finds a workaround in the title', () => {
    const result = triage({ title: 'Crash on launch (temporary fix: start with --safe)' });
    expect(result.priority).toBe('medium');
    expect(result.reasons[2]).toBe(
      'Workaround available ("temporary fix" in title): lowered from high to medium.',
    );
  });

  it('lowers a critical issue to high', () => {
    const result = triage({
      title: 'API is down in production',
      description: 'Mitigation: restart the gateway.',
    });
    expect(result).toMatchObject({ score: 5, priority: 'high' });
    expect(result.reasons[3]).toBe(
      'Workaround available ("mitigation" in description): lowered from critical to high.',
    );
  });

  it('leaves a low-priority issue alone', () => {
    const result = triage({ description: 'Workaround: use the old page.' });
    expect(result.priority).toBe('low');
    expect(result.reasons).toEqual(['No impact signals found (score 0); defaulting to low.']);
  });

  it('ignores a negated workaround', () => {
    const result = triage({ title: 'App crashes on launch', description: 'There is no workaround.' });
    expect(result.priority).toBe('high');
    expect(result.reasons).toHaveLength(2);
  });

  it('stacks with staleness', () => {
    const result = triage({
      title: 'API is down',
      description: 'Workaround: restart it.',
      createdAt: daysBefore(100),
    });
    expect(result.priority).toBe('low');
    expect(result.reasons.slice(2)).toEqual([
      'Workaround available ("workaround" in description): lowered from high to medium.',
      'Open for 100 days (stale at 90): lowered from medium to low.',
    ]);
  });
});

describe('staleness', () => {
  it('leaves an issue below the threshold alone', () => {
    const result = triage({ title: 'Cannot save', createdAt: daysBefore(89) });
    expect(result).toMatchObject({ ageDays: 89, priority: 'medium' });
    expect(result.reasons).toHaveLength(2);
  });

  it('does not round an issue up to the threshold', () => {
    const almost = new Date(Date.parse(NOW) - (90 * MS_PER_DAY - 1000)).toISOString();
    expect(triage({ title: 'Cannot save', createdAt: almost })).toMatchObject({
      ageDays: 89,
      priority: 'medium',
    });
  });

  it('lowers by one level exactly at the threshold', () => {
    const result = triage({ title: 'Cannot save', createdAt: daysBefore(90) });
    expect(result).toMatchObject({ ageDays: 90, priority: 'low' });
    expect(result.reasons[2]).toBe('Open for 90 days (stale at 90): lowered from medium to low.');
  });

  it('lowers issues well past the threshold', () => {
    const result = triage({ title: 'App crashes on launch', createdAt: daysBefore(400) });
    expect(result).toMatchObject({ ageDays: 400, priority: 'medium' });
    expect(result.reasons[2]).toBe('Open for 400 days (stale at 90): lowered from high to medium.');
  });

  it('leaves a low-priority issue alone', () => {
    const result = triage({ createdAt: daysBefore(400) });
    expect(result.priority).toBe('low');
    expect(result.reasons).toEqual(['No impact signals found (score 0); defaulting to low.']);
  });

  it('uses the staleDays option', () => {
    const sixDaysOld = triage({ title: 'Cannot save', createdAt: daysBefore(6) }, { now: NOW, staleDays: 7 });
    const sevenDaysOld = triage({ title: 'Cannot save', createdAt: daysBefore(7) }, { now: NOW, staleDays: 7 });
    expect(sixDaysOld.priority).toBe('medium');
    expect(sevenDaysOld.priority).toBe('low');
    expect(sevenDaysOld.reasons[2]).toBe('Open for 7 days (stale at 7): lowered from medium to low.');
  });

  it('treats every issue as stale when staleDays is 0', () => {
    const result = triage({ title: 'Cannot save' }, { now: NOW, staleDays: 0 });
    expect(result.priority).toBe('low');
    expect(result.reasons[2]).toBe('Open for 0 days (stale at 0): lowered from medium to low.');
  });
});

describe('security override', () => {
  it('is critical when the title mentions a vulnerability', () => {
    const result = triage({ title: 'XSS in the comment renderer' });
    expect(result).toMatchObject({ priority: 'critical', score: 5 });
    expect(result.reasons).toEqual([
      'Security concern ("xss" in title): security issues are always critical.',
    ]);
    expect(result.explanation).toBe(
      'Suggested priority: critical. Security concern ("xss" in title): security issues are always critical.',
    );
  });

  it('is critical when the description mentions a vulnerability', () => {
    const result = triage({ description: 'The login form is vulnerable to SQL injection.' });
    expect(result.priority).toBe('critical');
    expect(result.reasons).toEqual([
      'Security concern ("sql injection" in description): security issues are always critical.',
    ]);
  });

  it('is critical when a security label is present, whatever its case', () => {
    const result = triage({ labels: ['Security'] });
    expect(result.priority).toBe('critical');
    expect(result.reasons).toEqual([
      'Security concern (label "security"): security issues are always critical.',
    ]);
  });

  it('reports the label rather than the wording', () => {
    const result = triage({ title: 'XSS in comments', labels: ['security', 'cve'] });
    expect(result.reasons[0]).toBe('Security concern (label "security"): security issues are always critical.');
  });

  it('cannot be lowered by staleness, workarounds or low-priority labels', () => {
    const result = triage({
      title: 'Remote code execution in the parser',
      description: 'There is a workaround.',
      labels: ['p3', 'minor', 'typo'],
      createdAt: daysBefore(400),
    });
    expect(result).toMatchObject({ priority: 'critical', score: 5 });
    expect(result.reasons).toEqual([
      'Label "p3" subtracts 1.',
      'Label "minor" subtracts 1.',
      'Label "typo" subtracts 1.',
      'Security concern ("remote code execution" in title): security issues are always critical.',
    ]);
  });

  it('reports at least the critical threshold as its score', () => {
    expect(triage({ title: 'XSS' }).score).toBe(5);
    expect(triage({ title: 'XSS', labels: ['minor', 'typo'] }).score).toBe(5);
  });

  it('keeps a higher ordinary score', () => {
    const result = triage({ title: 'API is down, users cannot log in', labels: ['security'] });
    expect(result).toMatchObject({ priority: 'critical', score: 6 });
    expect(result.reasons[2]).toBe('Security concern (label "security"): security issues are always critical.');
  });

  it('is not triggered by ordinary failures', () => {
    for (const title of [
      'Invalid credentials are rejected',
      'Memory leak in the worker',
      'The merge force push fails',
    ]) {
      expect(triage({ title }).priority).not.toBe('critical');
    }
  });
});

describe('result', () => {
  it('starts with the suggested priority and joins every reason', () => {
    const result = triage({ title: 'Cannot save', labels: ['bug'] });
    expect(result.explanation).toBe(
      `Suggested priority: high. Blocking failure ("cannot" in title) adds 2. Label "bug" adds 1. Score 3 is in the high band (${BAND}).`,
    );
    expect(result.explanation).toBe(`Suggested priority: high. ${result.reasons.join(' ')}`);
  });

  it('reports the age of the issue', () => {
    expect(triage({ createdAt: daysBefore(12) }).ageDays).toBe(12);
  });

  it('returns a new, equal result on every call', () => {
    const first = triage({ title: 'Cannot save' });
    const second = triage({ title: 'Cannot save' });
    expect(first).toEqual(second);
    expect(first).not.toBe(second);
    expect(first.reasons).not.toBe(second.reasons);
  });
});

describe('triageIssues', () => {
  const issues: IssueInput[] = [
    { title: 'API is down', createdAt: FRESH },
    { title: 'Update the footer year', createdAt: FRESH },
    { title: 'Cannot save', createdAt: FRESH },
  ];

  it('returns one result per issue, in input order', () => {
    const results = triageIssues(issues, { now: NOW });
    expect(results.map((result) => result.priority)).toEqual(['high', 'low', 'medium']);
    expect(results[2]?.reasons[0]).toBe('Blocking failure ("cannot" in title) adds 2.');
  });

  it('returns an empty list for no issues', () => {
    expect(triageIssues([], { now: NOW })).toEqual([]);
  });

  it('rejects the first invalid issue', () => {
    const invalid: IssueInput = { title: '', createdAt: FRESH };
    expectTriageError(() => triageIssues([issues[0]!, invalid], { now: NOW }), 'INVALID_TITLE');
  });

  it('rejects invalid options before looking at the issues', () => {
    expectTriageError(() => triageIssues([], { staleDays: -1 }), 'INVALID_OPTIONS');
  });

  it('uses one reference time for every issue', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(NOW));
    const results = triageIssues([
      { title: 'Cannot save', createdAt: daysBefore(3) },
      { title: 'Cannot save', createdAt: new Date(Date.parse(NOW) - 3 * MS_PER_DAY - 1000).toISOString() },
    ]);
    expect(results.map((result) => result.ageDays)).toEqual([3, 3]);
  });
});


it("night-crew: keeps the first label when priority labels have equal floors", async () => {
  const actual = await triageIssue(JSON.parse("{\"title\":\"Update the footer year\",\"createdAt\":\"2026-06-15T09:00:00Z\",\"labels\":[\"p0\",\"blocker\"]}"), JSON.parse("{\"now\":\"2026-06-15T12:00:00Z\"}"));
  expect((actual as any)?.["reasons"]).toEqual(JSON.parse("[\"No impact signals found (score 0); defaulting to low.\",\"Priority label \\\"p0\\\" sets a floor of critical.\"]"));
});


it("night-crew: does not report a priority floor equal to the current band", async () => {
  const actual = await triageIssue(JSON.parse("{\"title\":\"Cannot save\",\"createdAt\":\"2026-06-15T09:00:00Z\",\"labels\":[\"p2\"]}"), JSON.parse("{\"now\":\"2026-06-15T12:00:00Z\"}"));
  expect((actual as any)?.["reasons"]).toEqual(JSON.parse("[\"Blocking failure (\\\"cannot\\\" in title) adds 2.\",\"Score 2 is in the medium band (medium from 2, high from 3, critical from 5).\"]"));
});
