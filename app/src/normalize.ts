import { ageInDays, parseIsoDate } from './dates.js';
import { TriageError } from './errors.js';
import type { NormalizedIssue } from './types.js';

/**
 * Validates and cleans an untrusted issue value.
 *
 * @param now reference time; `createdAt` must not be later than this.
 * @throws {TriageError} with a code naming the offending field.
 */
export function normalizeIssue(input: unknown, now: Date): NormalizedIssue {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw new TriageError('INVALID_ISSUE', 'Issue must be an object.');
  }
  const { title, description, labels, createdAt } = input as Record<string, unknown>;

  if (typeof title !== 'string' || title.trim() === '') {
    throw new TriageError('INVALID_TITLE', 'Issue title must be a non-empty string.');
  }

  let normalizedDescription = '';
  if (description !== undefined && description !== null) {
    if (typeof description !== 'string') {
      throw new TriageError('INVALID_DESCRIPTION', 'Issue description must be a string.');
    }
    normalizedDescription = description.trim();
  }

  let normalizedLabels: string[] = [];
  if (labels !== undefined && labels !== null) {
    if (!Array.isArray(labels)) {
      throw new TriageError('INVALID_LABELS', 'Issue labels must be an array of non-empty strings.');
    }
    for (const label of labels) {
      if (typeof label !== 'string' || label.trim() === '') {
        throw new TriageError('INVALID_LABELS', 'Issue labels must be an array of non-empty strings.');
      }
      const normalized = label.trim().toLowerCase();
      if (!normalizedLabels.includes(normalized)) normalizedLabels.push(normalized);
    }
  }

  if (typeof createdAt !== 'string') {
    throw new TriageError('INVALID_DATE', 'createdAt must be an ISO-8601 date or date-time string.');
  }
  const created = parseIsoDate(createdAt);
  if (created.getTime() > now.getTime()) {
    throw new TriageError(
      'FUTURE_DATE',
      `createdAt ${createdAt} is later than the reference time ${now.toISOString()}.`,
    );
  }

  return {
    title: title.trim(),
    description: normalizedDescription,
    labels: normalizedLabels,
    createdAt: created,
    ageDays: ageInDays(created, now),
  };
}
