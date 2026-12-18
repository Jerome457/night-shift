/** Priority levels, ordered from least to most urgent. */
// @ts-nocheck
function stryNS_9fa48() {
  var g = typeof globalThis === 'object' && globalThis && globalThis.Math === Math && globalThis || new Function("return this")();
  var ns = g.__stryker__ || (g.__stryker__ = {});
  if (ns.activeMutant === undefined && g.process && g.process.env && g.process.env.__STRYKER_ACTIVE_MUTANT__) {
    ns.activeMutant = g.process.env.__STRYKER_ACTIVE_MUTANT__;
  }
  function retrieveNS() {
    return ns;
  }
  stryNS_9fa48 = retrieveNS;
  return retrieveNS();
}
stryNS_9fa48();
function stryCov_9fa48() {
  var ns = stryNS_9fa48();
  var cov = ns.mutantCoverage || (ns.mutantCoverage = {
    static: {},
    perTest: {}
  });
  function cover() {
    var c = cov.static;
    if (ns.currentTestId) {
      c = cov.perTest[ns.currentTestId] = cov.perTest[ns.currentTestId] || {};
    }
    var a = arguments;
    for (var i = 0; i < a.length; i++) {
      c[a[i]] = (c[a[i]] || 0) + 1;
    }
  }
  stryCov_9fa48 = cover;
  cover.apply(null, arguments);
}
function stryMutAct_9fa48(id) {
  var ns = stryNS_9fa48();
  function isActive(id) {
    if (ns.activeMutant === id) {
      if (ns.hitCount !== void 0 && ++ns.hitCount > ns.hitLimit) {
        throw new Error('Stryker: Hit count limit reached (' + ns.hitCount + ')');
      }
      return true;
    }
    return false;
  }
  stryMutAct_9fa48 = isActive;
  return isActive(id);
}
export const PRIORITIES = ['low', 'medium', 'high', 'critical'] as const;
export type Priority = typeof PRIORITIES[number];

/** Position of a priority in {@link PRIORITIES}; higher means more urgent. */
export function priorityRank(priority: Priority): number {
  if (stryMutAct_9fa48("875")) {
    {}
  } else {
    stryCov_9fa48("875");
    return PRIORITIES.indexOf(priority);
  }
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