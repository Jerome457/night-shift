import { describe, expect, it, vi } from 'vitest';
import {
  CliUsageError,
  EXIT_INVALID_ISSUES,
  EXIT_OK,
  EXIT_USAGE,
  parseArgs,
  parseIssuesDocument,
  runCli,
  USAGE,
  type CliIo,
} from '../src/cli.js';

const NOW = '2026-06-15T12:00:00Z';
const FRESH = '2026-06-15T09:00:00Z';
const BAND = 'medium from 2, high from 3, critical from 5';

const ISSUES = [
  { title: 'Update the footer year', createdAt: '2026-06-14T08:00:00Z' },
  {
    title: 'Cannot export the report',
    description: 'It fails every time.',
    labels: ['bug'],
    createdAt: FRESH,
  },
  { title: 'XSS in the comment renderer', createdAt: '2026-06-10T12:00:00Z' },
];

function run(
  args: string[],
  files: Record<string, string> = {},
): { code: number; stdout: string; stderr: string } {
  const out: string[] = [];
  const err: string[] = [];
  const io: CliIo = {
    readFile(path) {
      const text = files[path];
      if (text === undefined) throw new Error(`ENOENT: no such file or directory, open '${path}'`);
      return text;
    },
    stdout: (text) => {
      out.push(text);
    },
    stderr: (text) => {
      err.push(text);
    },
  };
  const code = runCli(args, io);
  return { code, stdout: out.join(''), stderr: err.join('') };
}

function jsonFile(issues: unknown[]): string {
  return JSON.stringify(issues);
}

describe('parseArgs', () => {
  it('defaults to text output and the current time', () => {
    expect(parseArgs(['issues.json'])).toEqual({
      path: 'issues.json',
      format: 'text',
      now: undefined,
      staleDays: undefined,
    });
  });

  it('reads options given as separate words, before or after the path', () => {
    const expected = { path: 'issues.json', format: 'json', now: NOW, staleDays: 14 };
    expect(parseArgs(['issues.json', '--format', 'json', '--now', NOW, '--stale-days', '14'])).toEqual(expected);
    expect(parseArgs(['--format', 'json', '--now', NOW, '--stale-days', '14', 'issues.json'])).toEqual(expected);
  });

  it('reads options written with =', () => {
    const expected = { path: 'issues.json', format: 'json', now: NOW, staleDays: 14 };
    expect(parseArgs(['--format=json', `--now=${NOW}`, '--stale-days=14', 'issues.json'])).toEqual(expected);
    expect(parseArgs(['issues.json', `--now=${NOW}`])).toEqual({
      path: 'issues.json',
      format: 'text',
      now: NOW,
      staleDays: undefined,
    });
  });

  it('accepts decimal and large stale-day counts', () => {
    expect(parseArgs(['issues.json', '--stale-days', '2.5'])).toMatchObject({ staleDays: 2.5 });
    expect(parseArgs(['issues.json', '--stale-days', '1e3'])).toMatchObject({ staleDays: 1000 });
  });

  // Each row is one argument list, so it is wrapped in a tuple to keep it as a single argument.
  const helpArgs: [string[]][] = [
    [['-h']],
    [['--help']],
    [['issues.json', '--help']],
    [['--now', NOW, '-h']],
  ];

  it.each(helpArgs)('asks for help for %j', (args) => {
    expect(parseArgs(args)).toBe('help');
  });

  it.each([
    [[], 'Missing path to the issues JSON file.'],
    [['a.json', 'b.json'], 'Unexpected extra argument "b.json".'],
    [['--verbose', 'a.json'], 'Unknown option --verbose.'],
    [['a.json', '--verbose=1'], 'Unknown option --verbose.'],
    [['a.json', '--format'], 'Option --format needs a value.'],
    [['a.json', '--now'], 'Option --now needs a value.'],
    [['a.json', '--format', 'xml'], '--format must be "text" or "json", got "xml".'],
    [['a.json', '--format=xml'], '--format must be "text" or "json", got "xml".'],
    [['a.json', '--stale-days', '-1'], '--stale-days must be a number of days that is zero or more, got "-1".'],
    [['a.json', '--stale-days', 'abc'], '--stale-days must be a number of days that is zero or more, got "abc".'],
    [['a.json', '--stale-days='], '--stale-days must be a number of days that is zero or more, got "".'],
    [['a.json', '--stale-days', 'Infinity'], '--stale-days must be a number of days that is zero or more, got "Infinity".'],
  ])('rejects %j', (args, message) => {
    expect(() => parseArgs(args)).toThrow(CliUsageError);
    expect(() => parseArgs(args)).toThrow(message);
  });
});

describe('parseIssuesDocument', () => {
  it('reads a top-level array', () => {
    expect(parseIssuesDocument(jsonFile(ISSUES))).toEqual(ISSUES);
    expect(parseIssuesDocument('[]')).toEqual([]);
  });

  it('reads an object with an issues array', () => {
    expect(parseIssuesDocument(jsonFile(ISSUES))).toEqual(ISSUES);
    expect(parseIssuesDocument('{"issues":[{"title":"x"}]}')).toEqual([{ title: 'x' }]);
    expect(parseIssuesDocument('{"issues":[]}')).toEqual([]);
  });

  it('tolerates a byte-order mark and surrounding whitespace', () => {
    expect(parseIssuesDocument(`\uFEFF${jsonFile(ISSUES)}\n`).length).toBe(3);
    expect(parseIssuesDocument(' \n[]\n ')).toEqual([]);
  });

  it.each(['', '{', 'not json', '[{"title":}]', '[1,]'])('rejects %j as invalid JSON', (text) => {
    expect(() => parseIssuesDocument(text)).toThrow(CliUsageError);
    expect(() => parseIssuesDocument(text)).toThrow('Input is not valid JSON:');
  });

  it.each([
    'null',
    'true',
    '42',
    '"issues"',
    '{}',
    '{"items":[]}',
    '{"issues":null}',
    '{"issues":{}}',
    '{"issues":"x"}',
  ])('rejects %s as the wrong shape', (text) => {
    expect(() => parseIssuesDocument(text)).toThrow(CliUsageError);
    expect(() => parseIssuesDocument(text)).toThrow(
      'Expected a JSON array of issues, or an object with an "issues" array.',
    );
  });
});

describe('runCli', () => {
  it('prints a table sorted by priority, with a count header', () => {
    const { code, stdout, stderr } = run(['issues.json', '--now', NOW], {
      'issues.json': jsonFile(ISSUES),
    });
    expect(code).toBe(EXIT_OK);
    expect(stderr).toBe('');
    expect(stdout).toBe(`Triaged 3 issues (critical 1, high 1, low 1).

#3 [CRITICAL] score 5, open 5 days - XSS in the comment renderer
   Suggested priority: critical. Security concern ("xss" in title): security issues are always critical.
#2 [HIGH] score 3, open 0 days - Cannot export the report
   Suggested priority: high. Blocking failure ("cannot" in title) adds 2. Label "bug" adds 1. Score 3 is in the high band (${BAND}).
#1 [LOW] score 0, open 1 day - Update the footer year
   Suggested priority: low. No impact signals found (score 0); defaulting to low.
`);
  });

  it('uses singular wording for one issue and one day', () => {
    const { code, stdout } = run(['issues.json', '--now', NOW], {
      'issues.json': jsonFile([{ title: 'Update the footer year', createdAt: '2026-06-14T12:00:00Z' }]),
    });
    expect(code).toBe(EXIT_OK);
    expect(stdout).toBe(`Triaged 1 issue (low 1).

#1 [LOW] score 0, open 1 day - Update the footer year
   Suggested priority: low. No impact signals found (score 0); defaulting to low.
`);
  });

  it('prints JSON with the fields of the result', () => {
    const { code, stdout, stderr } = run(['issues.json', '--now', NOW, '--format', 'json'], {
      'issues.json': jsonFile(ISSUES),
    });
    expect(code).toBe(EXIT_OK);
    expect(stderr).toBe('');
    expect(stdout.endsWith('\n')).toBe(true);
    const report = JSON.parse(stdout);
    expect(report.errors).toEqual([]);
    expect(report.issues).toEqual([
      {
        index: 2,
        title: 'XSS in the comment renderer',
        priority: 'critical',
        score: 5,
        ageDays: 5,
        reasons: ['Security concern ("xss" in title): security issues are always critical.'],
        explanation:
          'Suggested priority: critical. Security concern ("xss" in title): security issues are always critical.',
      },
      {
        index: 1,
        title: 'Cannot export the report',
        priority: 'high',
        score: 3,
        ageDays: 0,
        reasons: [
          'Blocking failure ("cannot" in title) adds 2.',
          'Label "bug" adds 1.',
          `Score 3 is in the high band (${BAND}).`,
        ],
        explanation: `Suggested priority: high. Blocking failure ("cannot" in title) adds 2. Label "bug" adds 1. Score 3 is in the high band (${BAND}).`,
      },
      {
        index: 0,
        title: 'Update the footer year',
        priority: 'low',
        score: 0,
        ageDays: 1,
        reasons: ['No impact signals found (score 0); defaulting to low.'],
        explanation: 'Suggested priority: low. No impact signals found (score 0); defaulting to low.',
      },
    ]);
  });

  it('sorts by priority, then score, then file order', () => {
    const issues = [
      { title: 'Cannot save', createdAt: FRESH },
      { title: 'App crashes on launch', createdAt: FRESH },
      { title: 'Unable to upload', createdAt: FRESH },
      { title: 'The export fails', createdAt: FRESH },
      { title: 'Cannot save', createdAt: FRESH, labels: ['bug', 'regression'] },
    ];
    const { code, stdout } = run(['issues.json', '--now', NOW, '--format', 'json'], {
      'issues.json': jsonFile(issues),
    });
    expect(code).toBe(EXIT_OK);
    const report = JSON.parse(stdout);
    expect(report.issues.map((issue: { index: number; priority: string; score: number }) => [
      issue.index + 1,
      issue.priority,
      issue.score,
    ])).toEqual([
      [5, 'high', 4],
      [2, 'high', 3],
      [1, 'medium', 2],
      [3, 'medium', 2],
      [4, 'medium', 2],
    ]);
  });

  it('reports invalid issues on stderr, still reports the valid ones, and exits 1', () => {
    const issues = [
      { title: 'Cannot save', createdAt: FRESH },
      { title: '  Broken dates  ', createdAt: 'yesterday' },
      { title: 'API is down', createdAt: FRESH },
      'not an object',
      42,
    ];
    const { code, stdout, stderr } = run(['issues.json', '--now', NOW], {
      'issues.json': jsonFile(issues),
    });
    expect(code).toBe(EXIT_INVALID_ISSUES);
    expect(stdout).toBe(`Triaged 2 issues (high 1, medium 1).

#3 [HIGH] score 4, open 0 days - API is down
   Suggested priority: high. Service outage ("down" in title) adds 4. Score 4 is in the high band (${BAND}).
#1 [MEDIUM] score 2, open 0 days - Cannot save
   Suggested priority: medium. Blocking failure ("cannot" in title) adds 2. Score 2 is in the medium band (${BAND}).
`);
    expect(stderr).toBe(`Issue #2 "Broken dates": createdAt must be an ISO-8601 date (YYYY-MM-DD) or a date-time with a timezone, got "yesterday".
Issue #4: Issue must be an object.
Issue #5: Issue must be an object.
3 issues could not be triaged.
`);
  });

  it('includes invalid issues in JSON output', () => {
    const issues = [{ title: 'Cannot save', createdAt: FRESH }, { title: 'Broken dates', createdAt: 'yesterday' }];
    const { code, stdout, stderr } = run(['issues.json', '--now', NOW, '--format=json'], {
      'issues.json': jsonFile(issues),
    });
    expect(code).toBe(EXIT_INVALID_ISSUES);
    const report = JSON.parse(stdout);
    expect(report.issues).toHaveLength(1);
    expect(report.issues[0].index).toBe(0);
    expect(report.errors).toEqual([
      {
        index: 1,
        title: 'Broken dates',
        error: 'createdAt must be an ISO-8601 date (YYYY-MM-DD) or a date-time with a timezone, got "yesterday".',
      },
    ]);
    expect(stderr).toBe(`Issue #2 "Broken dates": createdAt must be an ISO-8601 date (YYYY-MM-DD) or a date-time with a timezone, got "yesterday".
1 issue could not be triaged.
`);
  });

  it('exits 1 with nothing triaged when every issue is invalid', () => {
    const { code, stdout, stderr } = run(['issues.json', '--now', NOW], {
      'issues.json': jsonFile([{ title: '', createdAt: FRESH }, null]),
    });
    expect(code).toBe(EXIT_INVALID_ISSUES);
    expect(stdout).toBe('No issues to triage.\n');
    expect(stderr).toBe(`Issue #1: Issue title must be a non-empty string.
Issue #2: Issue must be an object.
2 issues could not be triaged.
`);
  });

  it('accepts an empty list and an object with an issues array', () => {
    const empty = run(['issues.json', '--now', NOW], { 'issues.json': '[]' });
    expect(empty).toEqual({ code: EXIT_OK, stdout: 'No issues to triage.\n', stderr: '' });

    const wrapped = run(['issues.json', '--now', NOW], {
      'issues.json': `\uFEFF${JSON.stringify({ issues: ISSUES })}`,
    });
    expect(wrapped.code).toBe(EXIT_OK);
    expect(wrapped.stdout.startsWith('Triaged 3 issues (critical 1, high 1, low 1).')).toBe(true);
  });

  it('measures age against --now', () => {
    const files = { 'issues.json': jsonFile([{ title: 'Cannot save', createdAt: '2026-03-01T00:00:00Z' }]) };
    const fresh = run(['issues.json', '--now', '2026-03-15T00:00:00Z'], files);
    const stale = run(['issues.json', '--now', '2026-06-15T00:00:00Z'], files);
    expect(fresh.stdout).toContain('#1 [MEDIUM] score 2, open 14 days - Cannot save');
    expect(stale.stdout).toContain('#1 [LOW] score 2, open 106 days - Cannot save');
    expect(stale.stdout).toContain('Open for 106 days (stale at 90): lowered from medium to low.');
  });

  it('uses --stale-days', () => {
    const files = { 'issues.json': jsonFile([{ title: 'Cannot save', createdAt: '2026-03-01T00:00:00Z' }]) };
    const stale = run(['issues.json', '--now', '2026-03-08T00:00:00Z', '--stale-days', '7'], files);
    const fresh = run(['issues.json', '--now', '2026-03-08T00:00:00Z', '--stale-days=8'], files);
    expect(stale.stdout).toContain('Open for 7 days (stale at 7): lowered from medium to low.');
    expect(stale.stdout).toContain('[LOW]');
    expect(fresh.stdout).toContain('[MEDIUM]');
  });

  it('defaults to the current time', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(NOW));
    const withDefault = run(['issues.json'], { 'issues.json': jsonFile(ISSUES) });
    vi.useRealTimers();
    const explicit = run(['issues.json', '--now', NOW], { 'issues.json': jsonFile(ISSUES) });
    expect(withDefault).toEqual(explicit);
  });

  it('prints help on stdout and exits 0', () => {
    for (const args of [['-h'], ['--help'], ['issues.json', '--help']]) {
      expect(run(args)).toEqual({ code: EXIT_OK, stdout: USAGE, stderr: '' });
    }
    expect(USAGE).toContain('--format <text|json>');
    expect(USAGE).toContain('--now <iso-date>');
    expect(USAGE).toContain('--stale-days <n>');
  });

  it.each([
    [[], 'Missing path to the issues JSON file.'],
    [['--verbose', 'issues.json'], 'Unknown option --verbose.'],
    [['a.json', 'b.json'], 'Unexpected extra argument "b.json".'],
    [['issues.json', '--format'], 'Option --format needs a value.'],
    [['issues.json', '--format', 'xml'], '--format must be "text" or "json", got "xml".'],
    [['issues.json', '--stale-days', '-1'], '--stale-days must be a number of days that is zero or more, got "-1".'],
  ])('exits 2 with a message and usage help for %j', (args, message) => {
    const { code, stdout, stderr } = run(args, { 'issues.json': jsonFile(ISSUES) });
    expect(code).toBe(EXIT_USAGE);
    expect(stdout).toBe('');
    expect(stderr).toBe(`${message}\n\n${USAGE}`);
  });

  it('exits 2 when the file cannot be read', () => {
    const { code, stdout, stderr } = run(['missing.json', '--now', NOW]);
    expect(code).toBe(EXIT_USAGE);
    expect(stdout).toBe('');
    expect(stderr).toBe("ENOENT: no such file or directory, open 'missing.json'\n");
  });

  it('exits 2 when the file is not JSON', () => {
    const { code, stdout, stderr } = run(['issues.json'], { 'issues.json': '{ nope' });
    expect(code).toBe(EXIT_USAGE);
    expect(stdout).toBe('');
    expect(stderr.startsWith('Input is not valid JSON:')).toBe(true);
    expect(stderr.endsWith('\n')).toBe(true);
  });

  it('exits 2 when the JSON has the wrong shape', () => {
    const { code, stdout, stderr } = run(['issues.json'], { 'issues.json': '{"items":[]}' });
    expect(code).toBe(EXIT_USAGE);
    expect(stdout).toBe('');
    expect(stderr).toBe('Expected a JSON array of issues, or an object with an "issues" array.\n');
  });

  it('exits 2 for an unusable --now', () => {
    const { code, stdout, stderr } = run(['issues.json', '--now', 'yesterday'], {
      'issues.json': jsonFile(ISSUES),
    });
    expect(code).toBe(EXIT_USAGE);
    expect(stdout).toBe('');
    expect(stderr).toBe('options.now must be a Date or a valid ISO-8601 string.\n');
  });
});


it("night-crew: accepts an explicit text format", async () => {
  const actual = await parseArgs(JSON.parse("[\"issues.json\",\"--format\",\"text\"]"));
  expect((actual as any)?.["format"]).toEqual(JSON.parse("\"text\""));
});


it("night-crew: accepts zero as the stale-days boundary", async () => {
  const actual = await parseArgs(JSON.parse("[\"issues.json\",\"--stale-days\",\"0\"]"));
  expect((actual as any)?.["staleDays"]).toEqual(JSON.parse("0"));
});


it("night-crew: rejects a whitespace-only stale-days value", async () => {
  let didThrow = false;
  let error: unknown;
  try { await parseArgs(JSON.parse("[\"issues.json\",\"--stale-days\",\" \"]")); } catch (caught) { didThrow = true; error = caught; }
  expect(didThrow).toBe(true);
  expect((error as any)?.["message"]).toEqual(JSON.parse("\"--stale-days must be a number of days that is zero or more, got \\\" \\\".\""));
});


it("night-crew: preserves a byte-order mark inside a JSON string", async () => {
  const actual = await parseIssuesDocument(JSON.parse("\"[\\\"﻿\\\"]\""));
  expect((actual as any)).toEqual(JSON.parse("[\"﻿\"]"));
});


it("night-crew: sets the CliUsageError name on argument parsing failures", async () => {
  let didThrow = false;
  let error: unknown;
  try { await parseArgs(JSON.parse("[]")); } catch (caught) { didThrow = true; error = caught; }
  expect(didThrow).toBe(true);
  expect((error as any)?.["name"]).toEqual(JSON.parse("\"CliUsageError\""));
});
