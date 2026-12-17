import { parseIsoDate } from './dates.js';
import { TriageError } from './errors.js';
import { normalizeIssue } from './normalize.js';
import {
  findKeyword,
  findSecuritySignal,
  findWorkaround,
  labelRuleFor,
  TEXT_SIGNALS,
} from './signals.js';
import {
  PRIORITIES,
  priorityRank,
  type IssueInput,
  type NormalizedIssue,
  type Priority,
  type TriageOptions,
  type TriageResult,
} from './types.js';

/** Days an issue must be open before it counts as stale. */
export const DEFAULT_STALE_DAYS = 90;

/** Score at which each priority band starts. */
export const SCORE_THRESHOLDS = { medium: 2, high: 3, critical: 5 } as const;

export interface ResolvedOptions {
  now: Date;
  staleDays: number;
}

/**
 * Fills in defaults and validates the options.
 *
 * @throws {TriageError} with code `INVALID_OPTIONS`.
 */
export function resolveOptions(options: TriageOptions = {}): ResolvedOptions {
  const { now, staleDays = DEFAULT_STALE_DAYS } = options;

  let reference: Date | string;
  if (now === undefined) {
    reference = new Date();
  } else if (typeof now === 'string') {
    try {
      reference = parseIsoDate(now);
    } catch {
      throw new TriageError('INVALID_OPTIONS', 'options.now must be a Date or a valid ISO-8601 string.');
    }
  } else {
    reference = now;
  }
  if (!(reference instanceof Date) || Number.isNaN(reference.getTime())) {
    throw new TriageError('INVALID_OPTIONS', 'options.now must be a Date or a valid ISO-8601 string.');
  }
  if (typeof staleDays !== 'number' || !Number.isFinite(staleDays) || staleDays < 0) {
    throw new TriageError(
      'INVALID_OPTIONS',
      'options.staleDays must be a finite number of days that is zero or more.',
    );
  }
  return { now: reference, staleDays };
}

/** Maps a score to its priority band. */
export function priorityFromScore(score: number): Priority {
  if (score >= SCORE_THRESHOLDS.critical) return 'critical';
  if (score >= SCORE_THRESHOLDS.high) return 'high';
  if (score >= SCORE_THRESHOLDS.medium) return 'medium';
  return 'low';
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function oneLevelDown(priority: Priority): Priority {
  return PRIORITIES[priorityRank(priority) - 1] as Priority;
}

function buildResult(
  priority: Priority,
  score: number,
  ageDays: number,
  reasons: string[],
): TriageResult {
  return {
    priority,
    score,
    ageDays,
    reasons,
    explanation: [`Suggested priority: ${priority}.`, ...reasons].join(' '),
  };
}

/**
 * Runs the decision rules over a normalized issue, in this order:
 *
 * 1. security label or wording -> critical, nothing can lower it;
 * 2. score the text signals (once each) and the known labels -> priority band;
 * 3. a mentioned workaround lowers the band by one level;
 * 4. an issue open for `staleDays` or more lowers it by one more level;
 * 5. a priority label (p0, sev1, ...) raises the result to at least its floor.
 */
export function evaluate(issue: NormalizedIssue, staleDays: number): TriageResult {
  const reasons: string[] = [];
  let score = 0;

  for (const signal of TEXT_SIGNALS) {
    const hit = findKeyword(issue, signal.pattern);
    if (hit) {
      score += signal.weight;
      reasons.push(`${capitalize(signal.summary)} ("${hit.keyword}" in ${hit.where}) adds ${signal.weight}.`);
    }
  }

  let floor: Priority | undefined;
  let floorLabel = '';
  for (const label of issue.labels) {
    const rule = labelRuleFor(label);
    if (rule === undefined) continue;
    score += rule.weight;
    if (rule.weight !== 0) {
      const verb = rule.weight > 0 ? 'adds' : 'subtracts';
      reasons.push(`Label "${label}" ${verb} ${Math.abs(rule.weight)}.`);
    }
    if (rule.floor !== undefined && (floor === undefined || priorityRank(rule.floor) > priorityRank(floor))) {
      floor = rule.floor;
      floorLabel = label;
    }
  }

  const security = findSecuritySignal(issue);
  if (security) {
    const source =
      security.source === 'label' ? `label "${security.keyword}"` : `"${security.keyword}" in ${security.source}`;
    reasons.push(`Security concern (${source}): security issues are always critical.`);
    return buildResult('critical', Math.max(score, SCORE_THRESHOLDS.critical), issue.ageDays, reasons);
  }

  let priority = priorityFromScore(score);
  const { medium, high, critical } = SCORE_THRESHOLDS;
  if (score <= 0) {
    reasons.push(`No impact signals found (score ${score}); defaulting to low.`);
  } else if (priority === 'low') {
    reasons.push(`Score ${score} is below the medium threshold of ${medium}.`);
  } else {
    reasons.push(`Score ${score} is in the ${priority} band (medium from ${medium}, high from ${high}, critical from ${critical}).`);
  }

  if (priority !== 'low') {
    const workaround = findWorkaround(issue);
    if (workaround) {
      const lowered = oneLevelDown(priority);
      reasons.push(`Workaround available ("${workaround.keyword}" in ${workaround.where}): lowered from ${priority} to ${lowered}.`);
      priority = lowered;
    }
  }

  if (priority !== 'low' && issue.ageDays >= staleDays) {
    const lowered = oneLevelDown(priority);
    reasons.push(`Open for ${issue.ageDays} days (stale at ${staleDays}): lowered from ${priority} to ${lowered}.`);
    priority = lowered;
  }

  if (floor !== undefined && priorityRank(floor) > priorityRank(priority)) {
    reasons.push(`Priority label "${floorLabel}" sets a floor of ${floor}.`);
    priority = floor;
  }

  return buildResult(priority, score, issue.ageDays, reasons);
}

/**
 * Suggests a priority for one issue and explains the decision.
 *
 * @throws {TriageError} when the issue or the options are invalid.
 */
export function triageIssue(issue: IssueInput, options: TriageOptions = {}): TriageResult {
  const { now, staleDays } = resolveOptions(options);
  return evaluate(normalizeIssue(issue, now), staleDays);
}

/**
 * Triages several issues against one reference time, in input order.
 *
 * @throws {TriageError} for the first invalid issue or option.
 */
export function triageIssues(
  issues: readonly IssueInput[],
  options: TriageOptions = {},
): TriageResult[] {
  const { now, staleDays } = resolveOptions(options);
  return issues.map((issue) => evaluate(normalizeIssue(issue, now), staleDays));
}
