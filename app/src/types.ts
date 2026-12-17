/** Priority levels, ordered from least to most urgent. */
export const PRIORITIES = ['low', 'medium', 'high', 'critical'] as const;

export type Priority = (typeof PRIORITIES)[number];

/** Position of a priority in {@link PRIORITIES}; higher means more urgent. */
export function priorityRank(priority: Priority): number {
  return PRIORITIES.indexOf(priority);
}

/** An issue as accepted by `triageIssue`. */
export interface IssueInput {
  /** Short summary. Required, and non-empty after trimming. */
  title: string;
  /** Long body. Absent, `null` and whitespace-only all count as no description. */
  description?: string | null;
  /** Labels. Matching ignores case and surrounding whitespace; duplicates are ignored. */
  labels?: readonly string[] | null;
  /** Creation date: `YYYY-MM-DD`, or a date-time with an explicit timezone. */
  createdAt: string;
}

export interface TriageOptions {
  /** Reference time for age rules. Defaults to the current time. */
  now?: Date | string;
  /** Days an issue must be open before it counts as stale. Defaults to 90. */
  staleDays?: number;
}

/** A validated issue, in the form the rules see it. */
export interface NormalizedIssue {
  title: string;
  description: string;
  labels: string[];
  createdAt: Date;
  /** Whole days between `createdAt` and the reference time. */
  ageDays: number;
}

export interface TriageResult {
  priority: Priority;
  /** Sum of the weights of matched signals; at least the critical threshold for security issues. */
  score: number;
  ageDays: number;
  /** One sentence per rule that fired, in the order applied. */
  reasons: string[];
  /** `Suggested priority: <level>.` followed by the reasons. */
  explanation: string;
}
