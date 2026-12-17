import type { NormalizedIssue, Priority } from './types.js';

export type KeywordLocation = 'title' | 'description';

export interface KeywordHit {
  /** The matched text, lower-cased with whitespace collapsed. */
  keyword: string;
  where: KeywordLocation;
}

/** A phrase group looked up in the title and description; scores once per issue. */
export interface TextSignal {
  readonly id: string;
  readonly weight: number;
  /** Short phrase used in the explanation. */
  readonly summary: string;
  readonly keywords: readonly string[];
  /** Whole-word, case-insensitive pattern over `keywords`. */
  readonly pattern: RegExp;
}

/** What a label contributes to the decision. */
export interface LabelRule {
  /** Change to the score. */
  readonly weight: number;
  /** Lowest priority the label allows; applied after every adjustment. */
  readonly floor?: Priority;
}

const ESCAPE_REGEX = /[.*+?^${}()|[\]\\]/g;

/** Builds a case-insensitive, whole-word pattern; spaces match any run of whitespace. */
export function keywordPattern(keywords: readonly string[]): RegExp {
  const alternatives = keywords.map((keyword) =>
    keyword.replace(ESCAPE_REGEX, '\\$&').replace(/ /g, '\\s+'),
  );
  return new RegExp(`(?<!\\w)(?:${alternatives.join('|')})(?!\\w)`, 'i');
}

function textSignal(id: string, weight: number, summary: string, keywords: string[]): TextSignal {
  return { id, weight, summary, keywords, pattern: keywordPattern(keywords) };
}

/**
 * Impact signals looked up in the text. Each signal counts at most once per
 * issue, however many of its keywords occur and however often.
 */
export const TEXT_SIGNALS: readonly TextSignal[] = [
  textSignal('outage', 4, 'service outage', ['outage', 'down', 'unavailable', 'unreachable']),
  textSignal('data-loss', 4, 'data loss or corruption', [
    'data loss',
    'lost data',
    'data corruption',
    'corrupted',
  ]),
  textSignal('crash', 3, 'crash', ['crash', 'crashes', 'crashing']),
  textSignal('blocking', 2, 'blocking failure', [
    'blocker',
    'blocked',
    'cannot',
    "can't",
    'unable',
    'fails',
    'failing',
    'failure',
    'broken',
    'regression',
  ]),
  textSignal('urgency', 1, 'explicit urgency', [
    'urgent',
    'asap',
    'immediately',
    'emergency',
    'deadline',
  ]),
  textSignal('production', 1, 'production or customer impact', [
    'production',
    'customer',
    'customers',
  ]),
];

export const SECURITY_KEYWORDS: readonly string[] = [
  'vulnerability',
  'vulnerabilities',
  'exploit',
  'sql injection',
  'xss',
  'cross-site scripting',
  'remote code execution',
  'rce',
  'data breach',
  'security breach',
  'credential leak',
  'leaked credentials',
  'leaked password',
  'privilege escalation',
  'authentication bypass',
  'cve',
  'malware',
  'phishing',
  'backdoor',
];

export const SECURITY_PATTERN = keywordPattern(SECURITY_KEYWORDS);

export const SECURITY_LABELS: ReadonlySet<string> = new Set([
  'security',
  'security-incident',
  'vulnerability',
  'cve',
]);

export const WORKAROUND_KEYWORDS: readonly string[] = [
  'workaround',
  'work around',
  'mitigation',
  'temporary fix',
];

export const WORKAROUND_PATTERN = keywordPattern(WORKAROUND_KEYWORDS);

/** A negation shortly before the match means the workaround does not exist. */
const NEGATION_PATTERN =
  /\b(?:no|not|without|never|cannot|can't|don't|doesn't|isn't|aren't|hasn't|haven't)\b[^.!?\n]{0,40}$/i;

function labelRule(weight: number, floor?: Priority): LabelRule {
  return floor === undefined ? { weight } : { weight, floor };
}

/** Known labels. Priority labels set a floor; the rest nudge the score. */
export const LABEL_RULES: ReadonlyMap<string, LabelRule> = new Map<string, LabelRule>([
  ['p0', labelRule(0, 'critical')],
  ['sev0', labelRule(0, 'critical')],
  ['blocker', labelRule(0, 'critical')],
  ['critical', labelRule(0, 'critical')],
  ['p1', labelRule(0, 'high')],
  ['sev1', labelRule(0, 'high')],
  ['high', labelRule(0, 'high')],
  ['p2', labelRule(0, 'medium')],
  ['sev2', labelRule(0, 'medium')],
  ['medium', labelRule(0, 'medium')],
  ['regression', labelRule(1)],
  ['bug', labelRule(1)],
  ['production', labelRule(1)],
  ['customer', labelRule(1)],
  ['outage', labelRule(1)],
  ['minor', labelRule(-1)],
  ['cosmetic', labelRule(-1)],
  ['typo', labelRule(-1)],
  ['nit', labelRule(-1)],
  ['low', labelRule(-1)],
  ['p3', labelRule(-1)],
  ['sev3', labelRule(-1)],
  ['p4', labelRule(-1)],
  ['question', labelRule(-1)],
  ['support', labelRule(-1)],
  ['docs', labelRule(-1)],
  ['documentation', labelRule(-1)],
  ['duplicate', labelRule(-1)],
  ['wontfix', labelRule(-1)],
]);

export function labelRuleFor(label: string): LabelRule | undefined {
  return LABEL_RULES.get(label);
}

function normalizeHit(text: string): string {
  return text.replace(/\s+/g, ' ').toLowerCase();
}

/** Finds a keyword in the title, then the description. Reports the first hit only. */
export function findKeyword(issue: NormalizedIssue, pattern: RegExp): KeywordHit | null {
  const inTitle = pattern.exec(issue.title);
  if (inTitle) return { keyword: normalizeHit(inTitle[0]), where: 'title' };
  const inDescription = pattern.exec(issue.description);
  if (inDescription) return { keyword: normalizeHit(inDescription[0]), where: 'description' };
  return null;
}

export interface SecuritySignal {
  keyword: string;
  source: 'label' | KeywordLocation;
}

/** Security labels take precedence over security wording in the text. */
export function findSecuritySignal(issue: NormalizedIssue): SecuritySignal | null {
  const label = issue.labels.find((candidate) => SECURITY_LABELS.has(candidate));
  if (label !== undefined) return { keyword: label, source: 'label' };
  const hit = findKeyword(issue, SECURITY_PATTERN);
  return hit && { keyword: hit.keyword, source: hit.where };
}

/**
 * Finds a usable workaround. A negated mention ("no workaround") in one field
 * does not hide a positive one in the other.
 */
export function findWorkaround(issue: NormalizedIssue): KeywordHit | null {
  const fields: [KeywordLocation, string][] = [
    ['title', issue.title],
    ['description', issue.description],
  ];
  for (const [where, text] of fields) {
    const match = WORKAROUND_PATTERN.exec(text);
    if (match && !NEGATION_PATTERN.test(text.slice(0, match.index))) {
      return { keyword: normalizeHit(match[0]), where };
    }
  }
  return null;
}
