import { TriageError } from './errors.js';
import { resolveOptions, triageIssue } from './triage.js';
import {
  PRIORITIES,
  priorityRank,
  type IssueInput,
  type Priority,
  type TriageOptions,
  type TriageResult,
} from './types.js';

export const EXIT_OK = 0;
/** At least one issue was invalid; the valid ones were still reported. */
export const EXIT_INVALID_ISSUES = 1;
/** Bad arguments, unreadable file, or malformed JSON. */
export const EXIT_USAGE = 2;

export interface CliIo {
  readFile(path: string): string;
  stdout(text: string): void;
  stderr(text: string): void;
}

export interface CliOptions {
  path: string;
  format: 'text' | 'json';
  now?: string;
  staleDays?: number;
}

/** Bad command line or input file; the message is meant for the user. */
export class CliUsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CliUsageError';
  }
}

export const USAGE = `Usage: issue-triage <issues.json> [options]

Reads a JSON file of issues (an array, or an object with an "issues" array),
prints a suggested priority for each, most urgent first.

Options:
  --format <text|json>  Output format (default: text)
  --now <iso-date>      Reference time for age rules (default: current time)
  --stale-days <n>      Days before an open issue counts as stale (default: 90)
  -h, --help            Show this help

Exit codes: 0 all issues triaged; 1 some issues were invalid; 2 usage or input file error.
`;

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Parses the command line.
 *
 * @returns the options, or `'help'` when help was requested.
 * @throws {CliUsageError}
 */
export function parseArgs(argv: readonly string[]): CliOptions | 'help' {
  let path: string | undefined;
  let format: 'text' | 'json' = 'text';
  let now: string | undefined;
  let staleDays: number | undefined;

  for (let index = 0; index < argv.length; index += 1) {
    let arg = argv[index] as string;
    if (arg === '-h' || arg === '--help') return 'help';

    if (!arg.startsWith('--')) {
      if (path !== undefined) throw new CliUsageError(`Unexpected extra argument "${arg}".`);
      path = arg;
      continue;
    }

    let value: string | undefined;
    const equals = arg.indexOf('=');
    if (equals !== -1) {
      value = arg.slice(equals + 1);
      arg = arg.slice(0, equals);
    } else {
      value = argv[index + 1];
      index += 1;
    }
    if (value === undefined) throw new CliUsageError(`Option ${arg} needs a value.`);

    switch (arg) {
      case '--format':
        if (value !== 'text' && value !== 'json') {
          throw new CliUsageError(`--format must be "text" or "json", got "${value}".`);
        }
        format = value;
        break;
      case '--now':
        now = value;
        break;
      case '--stale-days': {
        const parsed = Number(value);
        if (value.trim() === '' || !Number.isFinite(parsed) || parsed < 0) {
          throw new CliUsageError(
            `--stale-days must be a number of days that is zero or more, got "${value}".`,
          );
        }
        staleDays = parsed;
        break;
      }
      default:
        throw new CliUsageError(`Unknown option ${arg}.`);
    }
  }

  if (path === undefined) throw new CliUsageError('Missing path to the issues JSON file.');
  return { path, format, now, staleDays };
}

/**
 * Reads the issue list out of a JSON document: a top-level array, or an object
 * with an `issues` array.
 *
 * @throws {CliUsageError} when the text is not JSON of that shape.
 */
export function parseIssuesDocument(text: string): unknown[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch (error) {
    throw new CliUsageError(`Input is not valid JSON: ${messageOf(error)}`);
  }
  if (Array.isArray(parsed)) return parsed;
  const nested =
    typeof parsed === 'object' && parsed !== null
      ? (parsed as Record<string, unknown>).issues
      : undefined;
  if (!Array.isArray(nested)) {
    throw new CliUsageError('Expected a JSON array of issues, or an object with an "issues" array.');
  }
  return nested;
}

export interface TriagedIssue extends TriageResult {
  /** Zero-based position in the input file. */
  index: number;
  title: string;
}

export interface FailedIssue {
  index: number;
  title: string;
  error: string;
}

function readTitle(raw: unknown): string {
  if (typeof raw === 'object' && raw !== null && !Array.isArray(raw)) {
    const title = (raw as Record<string, unknown>).title;
    if (typeof title === 'string') return title.trim();
  }
  return '';
}

function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`;
}

/** Table ordered by priority, most urgent first; the header summarises the counts. */
export function formatReport(issues: readonly TriagedIssue[]): string {
  if (issues.length === 0) return 'No issues to triage.\n';

  const counts = new Map<Priority, number>();
  for (const issue of issues) counts.set(issue.priority, (counts.get(issue.priority) ?? 0) + 1);
  const breakdown = [...PRIORITIES]
    .reverse()
    .filter((priority) => (counts.get(priority) ?? 0) > 0)
    .map((priority) => `${priority} ${counts.get(priority)}`)
    .join(', ');

  const lines = [`Triaged ${plural(issues.length, 'issue')} (${breakdown}).`, ''];
  for (const issue of issues) {
    lines.push(`#${issue.index + 1} [${issue.priority.toUpperCase()}] score ${issue.score}, open ${plural(issue.ageDays, 'day')} - ${issue.title}`);
    lines.push(`   ${issue.explanation}`);
  }
  return `${lines.join('\n')}\n`;
}

function formatFailures(failures: readonly FailedIssue[]): string {
  const lines = failures.map((failure) => {
    const title = failure.title === '' ? '' : ` "${failure.title}"`;
    return `Issue #${failure.index + 1}${title}: ${failure.error}`;
  });
  lines.push(`${plural(failures.length, 'issue')} could not be triaged.`);
  return `${lines.join('\n')}\n`;
}

/**
 * Runs the command line against the given I/O and returns the exit code.
 * Invalid issues do not stop the run; they are reported on stderr.
 */
export function runCli(argv: readonly string[], io: CliIo): number {
  let options: CliOptions | 'help';
  try {
    options = parseArgs(argv);
  } catch (error) {
    io.stderr(`${messageOf(error)}\n\n${USAGE}`);
    return EXIT_USAGE;
  }
  if (options === 'help') {
    io.stdout(USAGE);
    return EXIT_OK;
  }

  let issues: unknown[];
  let triageOptions: TriageOptions;
  try {
    issues = parseIssuesDocument(io.readFile(options.path));
    triageOptions = resolveOptions({ now: options.now, staleDays: options.staleDays });
  } catch (error) {
    io.stderr(`${messageOf(error)}\n`);
    return EXIT_USAGE;
  }

  const triaged: TriagedIssue[] = [];
  const failures: FailedIssue[] = [];
  issues.forEach((raw, index) => {
    try {
      const result = triageIssue(raw as IssueInput, triageOptions);
      triaged.push({ index, title: readTitle(raw), ...result });
    } catch (error) {
      if (!(error instanceof TriageError)) throw error;
      failures.push({ index, title: readTitle(raw), error: error.message });
    }
  });

  triaged.sort(
    (a, b) => priorityRank(b.priority) - priorityRank(a.priority) || b.score - a.score || a.index - b.index,
  );

  if (options.format === 'json') {
    io.stdout(`${JSON.stringify({ issues: triaged, errors: failures }, null, 2)}\n`);
  } else {
    io.stdout(formatReport(triaged));
  }

  if (failures.length > 0) {
    io.stderr(formatFailures(failures));
    return EXIT_INVALID_ISSUES;
  }
  return EXIT_OK;
}
