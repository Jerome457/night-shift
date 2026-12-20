# issue-triage

Rule-based issue triage. It takes an issue (title, description, labels, creation date) and
returns a suggested priority (`low`, `medium`, `high`, `critical`) together with a plain-language
explanation of every rule that fired.

The library has no runtime dependencies. This existing application and its tests are the target for [Test Gap Night Crew](../README.md); the crew proposes regression tests, not application code. See the [crew guide](../my-night-shift/README.md) for its separate runner and receipts.

## Quick start

From the repository root, run `cd app` and use that directory for the commands below. Use Node.js 24 LTS, or another version supported by the package (`^22.12.0 || ^24.0.0 || >=26.0.0`). The examples use Windows Command Prompt syntax. On macOS or Linux, use `npm` instead of `npm.cmd` and `examples/issues.json` instead of `examples\issues.json`.

```bat
npm.cmd ci
npm.cmd run typecheck
npm.cmd run build
npm.cmd test
npm.cmd run triage -- examples\issues.json --now 2026-12-17T12:00:00Z
```

To run the app's standalone mutation scan from the same directory:

```bat
.\node_modules\.bin\stryker.cmd run
```

On macOS or Linux, run `./node_modules/.bin/stryker run`.

## Library

```ts
import { triageIssue } from 'issue-triage';

const result = triageIssue(
  {
    title: 'API is down',
    description: 'Customers cannot log in.',
    labels: ['bug'],
    createdAt: '2026-06-15T09:00:00Z',
  },
  { now: '2026-06-15T12:00:00Z' },
);

result.priority;    // 'critical'
result.score;       // 8
result.ageDays;     // 0
result.reasons;     // ['Service outage ("down" in title) adds 4.', ...]
result.explanation; // 'Suggested priority: critical. Service outage ("down" in title) adds 4. ...'
```

| Option | Default | Meaning |
| --- | --- | --- |
| `now` | current time | Reference time for age rules. A `Date` or an ISO-8601 string. |
| `staleDays` | `90` | Days an issue must be open before it counts as stale. |

`triageIssues(issues, options)` returns one result per issue, in input order, all measured
against one reference time.

Invalid input throws a `TriageError` with a `code`: `INVALID_ISSUE`, `INVALID_TITLE`,
`INVALID_DESCRIPTION`, `INVALID_LABELS`, `INVALID_DATE`, `FUTURE_DATE` or `INVALID_OPTIONS`.

## How the priority is decided

The rules run in this order:

1. **Security override.** A security label or keyword makes the issue `critical`. Nothing later can lower it.
2. **Score the evidence.** Text signals and known labels add or subtract points; the total picks a band.
3. **Workaround.** If the text mentions one, the band drops by one level.
4. **Staleness.** If the issue has been open for `staleDays` or more, it drops by one more level.
5. **Priority label floor.** `p0`, `p1`, `p2` and their `sev` equivalents raise the result to at least their level.

### Text signals

Words are matched case-insensitively and only as whole words, in the title first and then the
description. Each signal counts once per issue, however many of its words occur and however often.

| Signal | Weight | Words |
| --- | --- | --- |
| Service outage | +4 | outage, down, unavailable, unreachable |
| Data loss or corruption | +4 | data loss, lost data, data corruption, corrupted |
| Crash | +3 | crash, crashes, crashing |
| Blocking failure | +2 | blocker, blocked, cannot, can't, unable, fails, failing, failure, broken, regression |
| Explicit urgency | +1 | urgent, asap, immediately, emergency, deadline |
| Production or customer impact | +1 | production, customer, customers |

### Labels

Labels are trimmed and lower-cased before matching, and duplicates count once.

| Effect | Labels |
| --- | --- |
| Floor `critical` | p0, sev0, blocker, critical |
| Floor `high` | p1, sev1, high |
| Floor `medium` | p2, sev2, medium |
| +1 | regression, bug, production, customer, outage |
| -1 | minor, cosmetic, typo, nit, low, p3, sev3, p4, question, support, docs, documentation, duplicate, wontfix |
| Security override | security, security-incident, vulnerability, cve |

Unknown labels are ignored.

### Bands

| Score | Band |
| --- | --- |
| 5 or more | `critical` |
| 3 to 4 | `high` |
| 2 | `medium` |
| 1 or less | `low` |

### Security

The override fires on the security labels above or on any of these words: vulnerability,
vulnerabilities, exploit, sql injection, xss, cross-site scripting, remote code execution, rce,
data breach, security breach, credential leak, leaked credentials, leaked password, privilege
escalation, authentication bypass, cve, malware, phishing, backdoor.

A security issue always reports a score of at least 5.

### Workarounds

The words workaround, work around, mitigation and temporary fix lower the band by one level. A
negated mention does not count: if no, not, without, never, cannot, can't, don't, doesn't, isn't,
aren't, hasn't or haven't appears in the same sentence within 40 characters before the word, the
workaround is taken not to exist.

## Input rules

- `title` is required and must be non-empty after trimming.
- `description` is an optional string; absent, `null` and blank all count as no description.
- `labels` is an optional array of non-empty strings.
- `createdAt` is required: either `YYYY-MM-DD`, read as midnight UTC, or a date-time with an explicit
  timezone such as `2026-06-15T09:00:00Z` or `2026-06-15T11:00:00+02:00`. Impossible dates such as
  `2023-02-29`, and times without a timezone, are rejected instead of being guessed.
- `createdAt` must not be later than `now`.

Nothing is silently defaulted: anything else throws a `TriageError`.

## CLI

```
issue-triage <issues.json> [--format text|json] [--now <iso-date>] [--stale-days <n>]
```

| Option | Default | Meaning |
| --- | --- | --- |
| `--format <text\|json>` | `text` | Output format. |
| `--now <iso-date>` | current time | Reference time for age rules. |
| `--stale-days <n>` | `90` | Days before an open issue counts as stale. |
| `-h`, `--help` | | Show usage. |

The input file is a JSON array of issues, or an object with an `issues` array. Each issue accepts
the same fields as the library (`title`, `description`, `labels`, `createdAt`).

The report lists issues most urgent first: by priority, then score, then position in the file. The
number at the start of each line is the issue's 1-based position in the file.

```text
Triaged 7 issues (critical 2, high 2, medium 1, low 2).

#6 [CRITICAL] score 8, open 0 days - Checkout API is down in production
   Suggested priority: critical. Service outage ("down" in title) adds 4. Blocking failure ("cannot" in description) adds 2. Production or customer impact ("production" in title) adds 1. Label "outage" adds 1. Score 8 is in the critical band (medium from 2, high from 3, critical from 5).
#5 [CRITICAL] score 5, open 2 days - Stored XSS in comment rendering
   Suggested priority: critical. Security concern (label "security"): security issues are always critical.
#2 [HIGH] score 4, open 4 days - Report export crashes on large workspaces
   Suggested priority: high. Crash ("crashes" in title) adds 3. Label "regression" adds 1. Score 4 is in the high band (medium from 2, high from 3, critical from 5).
#1 [HIGH] score 0, open 1 day - Latency spike on the dashboard
   Suggested priority: high. No impact signals found (score 0); defaulting to low. Priority label "p1" sets a floor of high.
#3 [MEDIUM] score 4, open 7 days - Two-factor codes are rejected for some users
   Suggested priority: medium. Blocking failure ("cannot" in description) adds 2. Production or customer impact ("customers" in description) adds 1. Label "bug" adds 1. Score 4 is in the high band (medium from 2, high from 3, critical from 5). Workaround available ("workaround" in description): lowered from high to medium.
#4 [LOW] score 2, open 138 days - SSH keys cannot be removed from a workspace
   Suggested priority: low. Blocking failure ("cannot" in title) adds 2. Score 2 is in the medium band (medium from 2, high from 3, critical from 5). Open for 138 days (stale at 90): lowered from medium to low.
#7 [LOW] score -1, open 0 days - Update the footer copyright year
   Suggested priority: low. Label "cosmetic" subtracts 1. No impact signals found (score -1); defaulting to low.
```

JSON output has the shape `{ "issues": [...], "errors": [...] }`, where each entry in `issues` is
the library result plus `index` and `title`, and each entry in `errors` has `index`, `title` and
`error`.

| Exit code | Meaning |
| --- | --- |
| 0 | Every issue was triaged. |
| 1 | Some issues were invalid. The valid ones are still reported; the invalid ones are listed on stderr. |
| 2 | Bad arguments, unreadable file, or JSON of the wrong shape. Nothing is triaged. |

## Scripts

| Command | What it does |
| --- | --- |
| `npm.cmd test` | Runs the Vitest suite once. |
| `npm.cmd run test:watch` | Runs Vitest in watch mode. |
| `npm.cmd run typecheck` | `tsc --noEmit` over `src` and `tests`. |
| `npm.cmd run build` | Emits `dist/` (JavaScript, declarations, source maps). |
| `npm.cmd run triage -- <file>` | Runs the built CLI. |

## Layout

```
src/
  types.ts             public types and the Priority levels
  errors.ts            TriageError
  dates.ts             strict ISO-8601 parsing and age in days
  normalize.ts         validation and cleaning of untrusted input
  signals.ts           keyword and label tables, matching
  triage.ts            the decision rules and the public entry points
  cli.ts               argument parsing, report formatting, runCli (no I/O of its own)
  bin/issue-triage.ts  thin wrapper that supplies the file system and stdio
tests/                 one test file per source module
examples/              sample input files
```

## Mutation testing and reports

[`src/`](src/) contains the implementation; [`tests/`](tests/) contains the Vitest suite. The standalone [`stryker.config.json`](stryker.config.json) uses the Vitest runner and per-test coverage. It reports progress and results in the terminal and generates JSON and HTML under `reports/mutation/`. Those app reports are generated working outputs, not currently tracked evidence. `dist/`, `coverage/`, and `.stryker-tmp/` are local outputs and are ignored.

Crew runs use a [separate Stryker configuration](../my-night-shift/stryker.config.json) and save run-specific receipts outside the app. The [archived six-hour report](../old_runs/run-ZruoG2/morning-report.v5.md) is tracked evidence; rerunning the standalone scan does not update it.

## Notes

- Keyword matching is deliberately simple: whole words, no stemming, and no handling of negation
  except for workarounds. "Down for maintenance" and "is not down" both count as an outage.
- The library has no I/O and no clock of its own. Pass `now` for reproducible results; without it,
  only the staleness rule and the future-date check depend on the current time.
- The rule tables and thresholds (`TEXT_SIGNALS`, `LABEL_RULES`, `SECURITY_KEYWORDS`,
  `SECURITY_LABELS`, `WORKAROUND_KEYWORDS`, `SCORE_THRESHOLDS`, `DEFAULT_STALE_DAYS`) are exported
  so the policy can be read or changed without touching the engine.
